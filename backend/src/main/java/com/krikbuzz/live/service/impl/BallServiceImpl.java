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
import com.krikbuzz.live.service.*;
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
    private final AiInsightsService aiInsightsService;
    private final NotificationService notificationService;
    private final MatchEventBroadcaster broadcaster;

    @Override
    @Transactional(readOnly = true)
    public BallsResponse getBallsSince(String matchId, long sinceSeq) {
        matchService.getMatchOrThrow(matchId);
        List<BallDto> balls = ballRepository
                .findByMatchIdAndUndoneFalseAndSeqGreaterThanOrderBySeqAsc(matchId, Math.max(0L, sinceSeq))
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
                ball.getNonStriker(),
                ball.getBowler(),
                ball.getRuns(),
                ball.getExtras(),
                ball.getExtraType() != null ? ball.getExtraType().name() : null,
                ball.isLegal(),
                ball.isWicket(),
                ball.getDismissalType(),
                ball.getPitchX(),
                ball.getPitchY(),
                ball.getWagonAngle(),
                ball.getWagonDistance(),
                ball.getCommentarySource() != null ? ball.getCommentarySource() : "INSTANT",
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
        incomingBall.setUndone(false);
        incomingBall.setCreatedAt(Instant.now());
        if (incomingBall.getCommentarySource() == null || incomingBall.getCommentarySource().isBlank()) {
            incomingBall.setCommentarySource("INSTANT");
        }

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
        match.setCurrentStriker(savedBall.getBatsman());
        if (savedBall.getNonStriker() != null) {
            match.setCurrentNonStriker(savedBall.getNonStriker());
        }
        match.setCurrentBowler(savedBall.getBowler());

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

        boolean firstInningsJustCompleted = false;
        boolean matchJustCompleted = false;
        String finalResult = null;
        int firstInningsTotal = 0;

        if (match.getCurrentInnings() == 1 && inningsEnded) {
            firstInningsJustCompleted = true;
            firstInningsTotal = match.getCurrentScore();
            match.setFirstInningsScore(firstInningsTotal);
            match.setTarget(firstInningsTotal + 1);
            match.setCurrentInnings(2);
            match.setCurrentScore(0);
            match.setWickets(0);
            match.setLegalBalls(0);
            match.setStatus(MatchStatus.LIVE);
        } else if (match.getCurrentInnings() == 2 && (inningsEnded || chaseWon)) {
            matchJustCompleted = true;
            if (chaseWon) {
                finalResult = match.getTeamB() + " won by " + (10 - match.getWickets()) + " wickets!";
            } else {
                int margin = Math.max(0, (match.getFirstInningsScore() != null ? match.getFirstInningsScore() : 0) - match.getCurrentScore());
                finalResult = margin == 0 ? "Match tied!" : match.getTeamA() + " won by " + margin + " runs!";
            }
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
                match.setResultText(finalResult);
                match.setStatus(MatchStatus.COMPLETED);
            }
        }

        matchRepository.save(match);

        int nextBaseOver = (match.getLegalBalls() / 6) + 1;
        boolean currentOverHasAnyBall = !overCompleted && (match.getLegalBalls() % 6 > 0 || !savedBall.isLegal())
                && ballRepository.existsByMatchIdAndInningsAndOverAndUndoneFalse(matchId, match.getCurrentInnings(), nextBaseOver);

        ScoreboardDto scoreboard = scoreboardService.buildScoreboard(
                match, savedBall.getSeq(), savedBall.getCommentary(), currentOverHasAnyBall
        );

        final WsBallEvent ballEvent = WsBallEvent.from(toDto(savedBall), scoreboard);
        final boolean notifyLeaderboard = overCompleted;
        final boolean notifyFirstInn = firstInningsJustCompleted;
        final boolean notifyMatchDone = matchJustCompleted;
        final String resultSnapshot = finalResult;
        final int firstScoreSnapshot = firstInningsTotal;
        final String savedBallId = savedBall.getId();
        final Ball snapshotBall = savedBall;
        final String matchTitle = match.getTitle();
        final String teamA = match.getTeamA();
        final String battingTeam = scoreboard.battingTeam();
        final int curScore = scoreboard.currentScore();
        final int curWickets = scoreboard.wickets();

        Runnable afterCommitTask = () -> {
            // Broadcast ball event immediately after DB commit (never blocked by AI)
            broadcaster.broadcastBall(matchId, ballEvent);
            if (notifyLeaderboard) {
                broadcaster.broadcastLeaderboardUpdated(matchId, innings, overNumber);
            }
            try {
                if (snapshotBall.getSeq() == 1L) {
                    notificationService.emitOnce(matchId, matchId + ":started", "MATCH_STARTED",
                            "Match Started!", matchTitle + " is now LIVE!");
                }
                if (snapshotBall.isWicket()) {
                    notificationService.emitOnce(
                            matchId,
                            matchId + ":wicket:" + snapshotBall.getSeq(),
                            "WICKET",
                            "WICKET! " + snapshotBall.getBatsman() + " OUT",
                            snapshotBall.getBowler() + " strikes (" + (snapshotBall.getDismissalType() != null ? snapshotBall.getDismissalType() : "out")
                                    + "). Score: " + battingTeam + " " + curScore + "/" + curWickets
                    );
                }
                if (notifyFirstInn) {
                    notificationService.emitOnce(matchId, matchId + ":inn1:done:" + snapshotBall.getSeq(), "INNINGS_COMPLETE",
                            "Innings 1 Complete!", teamA + " scored " + firstScoreSnapshot + ". Target: " + (firstScoreSnapshot + 1));
                }
                if (notifyMatchDone) {
                    notificationService.emitOnce(matchId, matchId + ":done:" + snapshotBall.getSeq(), "MATCH_COMPLETE",
                            "Match Finished!", resultSnapshot);
                }
            } catch (Exception ex) {
                log.error("Post-commit notification failed for match={} seq={}", matchId, snapshotBall.getSeq(), ex);
            }
            if (notifyFirstInn) {
                aiInsightsService.generateInningsSummaryAsync(matchId, 1);
            }
            if (notifyMatchDone) {
                aiInsightsService.generateMatchRecapAsync(matchId, resultSnapshot);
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
            ball.setCommentarySource("AI");
            ballRepository.save(ball);
            broadcaster.broadcastCommentaryUpdate(matchId, seq, commentary);
        });
    }
}
