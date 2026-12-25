package com.krikbuzz.live.ai;

import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.util.CricketMath;
import org.springframework.stereotype.Component;

import java.util.*;

/**
 * Builds strictly factual structured JSON context from PostgreSQL match & ball rows
 * so Ask the Match never hallucinates or invents cricket statistics.
 */
@Component
public class MatchContextBuilder {

    public Map<String, Object> buildContext(Match match, List<Ball> inningsBalls) {
        String battingTeam = match.getCurrentInnings() == 1 ? match.getTeamA() : match.getTeamB();
        String bowlingTeam = match.getCurrentInnings() == 1 ? match.getTeamB() : match.getTeamA();

        Map<String, Object> ctx = new LinkedHashMap<>();
        ctx.put("matchId", match.getId());
        ctx.put("title", match.getTitle());
        ctx.put("status", match.getStatus().name());
        ctx.put("currentInnings", match.getCurrentInnings());
        ctx.put("battingTeam", battingTeam);
        ctx.put("bowlingTeam", bowlingTeam);
        ctx.put("score", match.getCurrentScore());
        ctx.put("wickets", match.getWickets());
        ctx.put("legalBalls", match.getLegalBalls());
        ctx.put("overs", CricketMath.formatOvers(match.getLegalBalls()));
        ctx.put("runRate", CricketMath.calculateRunRate(match.getCurrentScore(), match.getLegalBalls()));
        ctx.put("maxOvers", match.getMaxOvers());
        ctx.put("target", match.getTarget());
        ctx.put("totalDeliveriesRecorded", inningsBalls.size());

        if (match.getCurrentInnings() == 2 && match.getTarget() != null) {
            ctx.put("runsNeeded", Math.max(0, match.getTarget() - match.getCurrentScore()));
            ctx.put("ballsRemaining", Math.max(0, match.getMaxOvers() * 6 - match.getLegalBalls()));
            ctx.put("requiredRunRate", CricketMath.calculateRequiredRunRate(
                    match.getTarget(), match.getCurrentScore(), match.getLegalBalls(), match.getMaxOvers()
            ));
        }

        // Aggregate batter stats
        Map<String, int[]> batterStats = new LinkedHashMap<>(); // [runs, balls]
        Map<String, int[]> bowlerStats = new LinkedHashMap<>(); // [runsConceded, wickets, legalBalls]
        Map<Integer, int[]> overStats = new TreeMap<>();        // [runs, wickets, legalBalls]

        for (Ball b : inningsBalls) {
            int[] bt = batterStats.computeIfAbsent(b.getBatsman(), k -> new int[]{0, 0});
            bt[0] += b.getRuns();
            if (b.isLegal()) {
                bt[1] += 1;
            }

            int[] bw = bowlerStats.computeIfAbsent(b.getBowler(), k -> new int[]{0, 0, 0});
            bw[0] += b.getRuns() + b.getExtras();
            if (b.isWicket()) {
                bw[1] += 1;
            }
            if (b.isLegal()) {
                bw[2] += 1;
            }

            int[] ov = overStats.computeIfAbsent(b.getOver(), k -> new int[]{0, 0, 0});
            ov[0] += b.getRuns() + b.getExtras();
            if (b.isWicket()) {
                ov[1] += 1;
            }
            if (b.isLegal()) {
                ov[2] += 1;
            }
        }

        // Top scorer
        Map.Entry<String, int[]> topEntry = batterStats.entrySet().stream()
                .max(Comparator.comparingInt(e -> e.getValue()[0]))
                .orElse(null);
        if (topEntry != null) {
            ctx.put("topScorer", Map.of(
                    "name", topEntry.getKey(),
                    "runs", topEntry.getValue()[0],
                    "balls", topEntry.getValue()[1]
            ));
        } else {
            ctx.put("topScorer", null);
        }

        // Current batsman & bowler from latest delivery
        if (!inningsBalls.isEmpty()) {
            Ball last = inningsBalls.get(inningsBalls.size() - 1);
            ctx.put("currentBatsman", last.getBatsman());
            ctx.put("currentBowler", last.getBowler());
            ctx.put("lastBallCommentary", last.getCommentary());
        } else {
            ctx.put("currentBatsman", null);
            ctx.put("currentBowler", null);
        }

        // Last completed over (legal balls == 6)
        Map.Entry<Integer, int[]> lastCompleted = overStats.entrySet().stream()
                .filter(e -> e.getValue()[2] >= 6)
                .reduce((first, second) -> second)
                .orElse(null);
        if (lastCompleted != null) {
            ctx.put("lastCompletedOver", Map.of(
                    "overNumber", lastCompleted.getKey(),
                    "runs", lastCompleted.getValue()[0],
                    "wickets", lastCompleted.getValue()[1]
            ));
        } else {
            ctx.put("lastCompletedOver", null);
        }

        // Summary list of batters
        List<Map<String, Object>> battersList = new ArrayList<>();
        batterStats.forEach((name, s) -> battersList.add(Map.of(
                "name", name, "runs", s[0], "balls", s[1]
        )));
        ctx.put("batters", battersList);

        // Summary list of bowlers
        List<Map<String, Object>> bowlersList = new ArrayList<>();
        bowlerStats.forEach((name, s) -> bowlersList.add(Map.of(
                "name", name, "runsConceded", s[0], "wickets", s[1], "overs", CricketMath.formatOvers(s[2])
        )));
        ctx.put("bowlers", bowlersList);

        return ctx;
    }
}
