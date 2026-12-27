package com.krikbuzz.live.service.impl;

import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.service.MatchService;
import com.krikbuzz.live.service.ScoreboardService;
import com.krikbuzz.live.util.CricketMath;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ScoreboardServiceImpl implements ScoreboardService {

    private final MatchService matchService;
    private final BallRepository ballRepository;

    @Override
    @Transactional(readOnly = true)
    public ScoreboardDto getScoreboard(String matchId) {
        Match match = matchService.getMatchOrThrow(matchId);
        Optional<Ball> latestBall = ballRepository.findTopByMatchIdAndUndoneFalseOrderBySeqDesc(matchId);
        long latestSeq = latestBall.map(Ball::getSeq).orElse(0L);
        String lastCommentary = latestBall.map(Ball::getCommentary)
                .orElse("Match is warming up under the Neon Stadium lights.");
        int nextBaseOver = (match.getLegalBalls() / 6) + 1;
        boolean currentOverHasAnyBall = latestBall
                .map(b -> b.getInnings() == match.getCurrentInnings() && b.getOver() == nextBaseOver)
                .orElse(false);
        return buildScoreboard(match, latestSeq, lastCommentary, currentOverHasAnyBall);
    }

    @Override
    public ScoreboardDto buildScoreboard(Match match, long latestSeq, String lastCommentary, boolean currentOverHasAnyBall) {
        String battingTeam = match.getCurrentInnings() == 1 ? match.getTeamA() : match.getTeamB();
        String bowlingTeam = match.getCurrentInnings() == 1 ? match.getTeamB() : match.getTeamA();

        Integer runsNeeded = null;
        Integer ballsRemaining = null;
        Double requiredRunRate = null;

        if (match.getCurrentInnings() == 2 && match.getTarget() != null) {
            runsNeeded = Math.max(0, match.getTarget() - match.getCurrentScore());
            ballsRemaining = Math.max(0, match.getMaxOvers() * 6 - match.getLegalBalls());
            requiredRunRate = CricketMath.calculateRequiredRunRate(
                    match.getTarget(), match.getCurrentScore(), match.getLegalBalls(), match.getMaxOvers()
            );
        }

        return new ScoreboardDto(
                match.getId(),
                match.getTitle(),
                match.getTeamA(),
                match.getTeamB(),
                battingTeam,
                bowlingTeam,
                match.getStatus().name(),
                match.getCurrentInnings(),
                match.getCurrentScore(),
                match.getWickets(),
                match.getLegalBalls(),
                CricketMath.formatOvers(match.getLegalBalls()),
                CricketMath.calculateRunRate(match.getCurrentScore(), match.getLegalBalls()),
                match.getTarget(),
                match.getFirstInningsScore(),
                runsNeeded,
                ballsRemaining,
                requiredRunRate,
                match.getMaxOvers(),
                CricketMath.upcomingPredictableOver(match.getLegalBalls(), currentOverHasAnyBall),
                latestSeq,
                match.getCurrentStriker(),
                match.getCurrentNonStriker(),
                match.getCurrentBowler(),
                match.getSeriesName(),
                match.getVenue(),
                match.getResultText(),
                lastCommentary
        );
    }
}
