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
        int nonStrikerIdx = Math.min(10, match.getWickets() + ((match.getLegalBalls() + 1) % 2));

        String batsman = rosterProvider.getBatter(battingTeam, strikerIdx);
        String nonStriker = rosterProvider.getBatter(battingTeam, nonStrikerIdx);
        String bowler = rosterProvider.getBowler(bowlingTeam, overIndex);

        ThreadLocalRandom rng = ThreadLocalRandom.current();
        int roll = rng.nextInt(100);

        int runs = 0;
        int extras = 0;
        ExtraType extraType = null;
        boolean legal = true;
        boolean wicket = false;
        String dismissalType = null;

        if (roll < 28) {
            runs = 0;
        } else if (roll < 56) {
            runs = 1;
        } else if (roll < 68) {
            runs = 2;
        } else if (roll < 70) {
            runs = 3;
        } else if (roll < 82) {
            runs = 4;
        } else if (roll < 88) {
            runs = 6;
        } else if (roll < 93) {
            wicket = true;
            dismissalType = DISMISSAL_TYPES.get(rng.nextInt(DISMISSAL_TYPES.size()));
        } else if (roll < 97) {
            extras = 1;
            extraType = ExtraType.WIDE;
            legal = false;
        } else {
            extras = 1;
            extraType = ExtraType.NO_BALL;
            legal = false;
            runs = rng.nextBoolean() ? 1 : 0;
        }

        // Normalized pitch landing coordinates (x: 0=off side to 1=leg side, y: 0=batter crease to 1=good/short)
        double pitchX = extraType == ExtraType.WIDE ? (rng.nextBoolean() ? 0.14 : 0.86) : round2(0.28 + rng.nextDouble() * 0.44);
        double pitchY = wicket ? round2(0.18 + rng.nextDouble() * 0.35) : round2(0.12 + rng.nextDouble() * 0.68);

        // Wagon wheel angle (degrees 0..360) and normalized distance (0..1)
        Double wagonAngle = null;
        Double wagonDistance = null;
        if (runs > 0 || wicket) {
            wagonAngle = round2(rng.nextDouble() * 360.0);
            wagonDistance = switch (runs) {
                case 6 -> round2(0.92 + rng.nextDouble() * 0.08);
                case 4 -> round2(0.84 + rng.nextDouble() * 0.08);
                case 3 -> round2(0.65 + rng.nextDouble() * 0.15);
                case 2 -> round2(0.50 + rng.nextDouble() * 0.20);
                case 1 -> round2(0.28 + rng.nextDouble() * 0.28);
                default -> round2(0.22 + rng.nextDouble() * 0.45);
            };
        }

        return Ball.builder()
                .batsman(batsman)
                .nonStriker(nonStriker)
                .bowler(bowler)
                .runs(runs)
                .extras(extras)
                .extraType(extraType)
                .legal(legal)
                .wicket(wicket)
                .dismissalType(dismissalType)
                .pitchX(pitchX)
                .pitchY(pitchY)
                .wagonAngle(wagonAngle)
                .wagonDistance(wagonDistance)
                .commentarySource("INSTANT")
                .commentary("")
                .build();
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
