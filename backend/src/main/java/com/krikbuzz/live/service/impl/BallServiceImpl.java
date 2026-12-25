package com.krikbuzz.live.service.impl;

import com.krikbuzz.live.dto.match.BallDto;
import com.krikbuzz.live.dto.match.BallsResponse;
import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.dto.match.WsBallEvent;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.entity.MatchStatus;
import com.krikbuzz.live.exception.ResourceNotFoundException;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.repository.MatchRepository;
import com.krikbuzz.live.service.BallService;
import com.krikbuzz.live.service.CommentaryService;
import com.krikbuzz.live.service.MatchService;
import com.krikbuzz.live.service.PredictionService;
import com.krikbuzz.live.service.ScoreboardService;
import com.krikbuzz.live.util.CricketMath;
import com.krikbuzz.live.websocket.MatchEventBroadcaster;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Instant;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class BallServiceImpl implements BallService {

    private final MatchRepository matchRepository;
    private final MatchService matchService;
    private final BallRepository ballRepository;
    private final ScoreboardService scoreboardService;
    private final PredictionService predictionService;
    private final CommentaryService commentaryService;
    private final MatchEventBroadcaster broadcaster;

    @Override
    @Transactional(readOnly = true)
    public BallsResponse getBallsSince(String matchId, long sinceSeq) {
        matchService.getMatchOrThrow(matchId);
        List<BallDto> balls = ballRepository
                .findByMatchIdAndSeqGreaterThanOrderBySeqAsc(matchId, Math.max(0L, sinceSeq))
                .stream()
                .map(this::toDto)
                .toList();
        return new BallsResponse(balls);
    }

    @Override
    public BallDto toDto(Ball ball) {
        return new BallDto(
                ball.getId(),
                ball.getMatchId(),
                ball.getSeq(),
                ball.getInnings(),
                ball.getOver(),
                ball.getBall(),
                ball.getBatsman(),
                ball.getBowler(),
                ball.getRuns(),
                ball.getExtras(),
                ball.getExtraType() != null ? ball.getExtraType().name() : null,
                ball.isLegal(),
                ball.isWicket(),
                ball.getDismissalType(),
                ball.getCommentary(),
                ball.getCreatedAt()
        );
    }

    @Override
    @Transactional
    public ScoreboardDto recordDelivery(String matchId, Ball incomingBall) {
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));

        long nextSeq = ballRepository.findMaxSeqByMatchId(matchId) + 1;

        int innings = match.getCurrentInnings();
        int legalBefore = match.getLegalBalls();
        int overNumber = CricketMath.nextDeliveryOver(legalBefore);
        int ballNumber = CricketMath.nextDeliveryBall(legalBefore);

        incomingBall.setMatchId(matchId);
        incomingBall.setSeq(nextSeq);
        incomingBall.setInnings(innings);
        incomingBall.setOver(overNumber);
        incomingBall.setBall(ballNumber);
        incomingBall.setCreatedAt(Instant.now());

        // Instant deterministic commentary so live score & broadcast never wait on AI APIs.
        String instantCommentary = commentaryService.buildInstantCommentary(incomingBall);
        incomingBall.setCommentary(instantCommentary);

        Ball savedBall = ballRepository.save(incomingBall);

        // Update scoreboard atomically inside the same transaction
        int totalBallRuns = savedBall.getRuns() + savedBall.getExtras();
        match.setCurrentScore(match.getCurrentScore() + totalBallRuns);
        if (savedBall.isWicket()) {
            match.setWickets(Math.min(10, match.getWickets() + 1));
        }
        if (savedBall.isLegal()) {
            match.setLegalBalls(match.getLegalBalls() + 1);
        }

        // Check if an over just completed -> score predictions for that over!
        boolean overCompleted = savedBall.isLegal() && (match.getLegalBalls() % 6 == 0);
        if (overCompleted) {
            int scored = predictionService.scoreOver(matchId, innings, overNumber);
            if (scored > 0) {
                log.info("Scored {} predictions for match={} innings={} over={}", scored, matchId, innings, overNumber);
            }
        }

        // Handle innings progression / match reset for continuous demo match
        boolean inningsEnded = match.getWickets() >= 10 || match.getLegalBalls() >= match.getMaxOvers() * 6;
        boolean chaseWon = match.getCurrentInnings() == 2
                && match.getTarget() != null
                && match.getCurrentScore() >= match.getTarget();

        if (match.getCurrentInnings() == 1 && inningsEnded) {
            match.setFirstInningsScore(match.getCurrentScore());
            match.setTarget(match.getCurrentScore() + 1);
            match.setCurrentInnings(2);
            match.setCurrentScore(0);
            match.setWickets(0);
            match.setLegalBalls(0);
            match.setStatus(MatchStatus.LIVE);
        } else if (match.getCurrentInnings() == 2 && (inningsEnded || chaseWon)) {
            if ("demo".equals(match.getId())) {
                // Always-live demo match seamlessly rolls into a fresh innings cycle
                match.setFirstInningsScore(null);
                match.setTarget(null);
                match.setCurrentInnings(1);
                match.setCurrentScore(0);
                match.setWickets(0);
                match.setLegalBalls(0);
                match.setStatus(MatchStatus.LIVE);
            } else {
                match.setStatus(MatchStatus.COMPLETED);
            }
        }

        matchRepository.save(match);

        int nextBaseOver = (match.getLegalBalls() / 6) + 1;
        boolean currentOverHasAnyBall = !overCompleted && (match.getLegalBalls() % 6 > 0 || !savedBall.isLegal())
                && ballRepository.existsByMatchIdAndInningsAndOver(matchId, match.getCurrentInnings(), nextBaseOver);

        ScoreboardDto scoreboard = scoreboardService.buildScoreboard(
                match, savedBall.getSeq(), savedBall.getCommentary(), currentOverHasAnyBall
        );

        final WsBallEvent ballEvent = WsBallEvent.from(toDto(savedBall), scoreboard);
        final boolean notifyLeaderboard = overCompleted;
        final String savedBallId = savedBall.getId();
        final Ball snapshotBall = savedBall;

        Runnable afterCommitTask = () -> {
            // Broadcast ball event immediately after DB commit (never blocked by AI)
            broadcaster.broadcastBall(matchId, ballEvent);
            if (notifyLeaderboard) {
                broadcaster.broadcastLeaderboardUpdated(matchId, innings, overNumber);
            }
            // Kick off non-blocking async AI commentary enrichment
            commentaryService.generateAndPublishAiCommentaryAsync(
                    savedBallId, matchId, snapshotBall, scoreboard
            );
        };

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    afterCommitTask.run();
                }
            });
        } else {
            afterCommitTask.run();
        }

        return scoreboard;
    }

    @Override
    @Transactional
    public void updateCommentary(String ballId, String matchId, long seq, String commentary) {
        ballRepository.findById(ballId).ifPresent(ball -> {
            ball.setCommentary(commentary);
            ballRepository.save(ball);
            broadcaster.broadcastCommentaryUpdate(matchId, seq, commentary);
        });
    }
}
