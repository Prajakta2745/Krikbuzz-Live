package com.krikbuzz.live.simulator;

import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.ExtraType;
import com.krikbuzz.live.entity.Match;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

@Component
@RequiredArgsConstructor
public class CricketDeliveryGenerator {

    private final MatchRosterProvider rosterProvider;

    private static final List<String> DISMISSAL_TYPES = List.of(
            "caught behind", "bowled", "lbw", "caught at deep mid-wicket", "caught at long-on", "run out"
    );

    public Ball generateNextDelivery(Match match) {
        String battingTeam = match.getCurrentInnings() == 1 ? match.getTeamA() : match.getTeamB();
        String bowlingTeam = match.getCurrentInnings() == 1 ? match.getTeamB() : match.getTeamA();

        int overIndex = match.getLegalBalls() / 6;
        int strikerIdx = Math.min(10, match.getWickets() + (match.getLegalBalls() % 2));

        String batsman = rosterProvider.getBatter(battingTeam, strikerIdx);
        String bowler = rosterProvider.getBowler(bowlingTeam, overIndex);

        int roll = ThreadLocalRandom.current().nextInt(100);

        int runs = 0;
        int extras = 0;
        ExtraType extraType = null;
        boolean legal = true;
        boolean wicket = false;
        String dismissalType = null;

        if (roll < 28) {
            // Dot ball (28%)
            runs = 0;
        } else if (roll < 56) {
            // Single (28%)
            runs = 1;
        } else if (roll < 68) {
            // Double (12%)
            runs = 2;
        } else if (roll < 70) {
            // Triple (2%)
            runs = 3;
        } else if (roll < 82) {
            // Boundary FOUR (12%)
            runs = 4;
        } else if (roll < 88) {
            // SIX (6%)
            runs = 6;
        } else if (roll < 93) {
            // Wicket (5%)
            wicket = true;
            dismissalType = DISMISSAL_TYPES.get(ThreadLocalRandom.current().nextInt(DISMISSAL_TYPES.size()));
        } else if (roll < 97) {
            // Wide (4%) - illegal delivery
            extras = 1;
            extraType = ExtraType.WIDE;
            legal = false;
        } else {
            // No-ball (3%) - illegal delivery
            extras = 1;
            extraType = ExtraType.NO_BALL;
            legal = false;
            runs = ThreadLocalRandom.current().nextBoolean() ? 1 : 0;
        }

        return Ball.builder()
                .batsman(batsman)
                .bowler(bowler)
                .runs(runs)
                .extras(extras)
                .extraType(extraType)
                .legal(legal)
                .wicket(wicket)
                .dismissalType(dismissalType)
                .commentary("")
                .build();
    }
}
