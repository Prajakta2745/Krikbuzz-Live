package com.krikbuzz.live.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.live.dto.ai.AiSummaryDto;
import com.krikbuzz.live.entity.AiSummary;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.ExtraType;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.entity.MatchStatus;
import com.krikbuzz.live.repository.AiSummaryRepository;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.repository.MatchRepository;
import com.krikbuzz.live.util.CricketMath;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * Idempotently populates real ball-by-ball deliveries and deterministic summaries
 * for the historical seeded completed match (completed-ind-aus-0) when its balls table
 * is empty. Does NOT create fake users, predictions, or leaderboard scores.
 *
 * Match summary matches V3 seed:
 *   Innings 1 — AUS: 180/7 (20.0 overs)
 *   Innings 2 — IND: 184/5 (19.3 overs) — IND won by 5 wickets (3 balls left)
 */
@Slf4j
@Component
@Order(20)
@RequiredArgsConstructor
public class CompletedMatchSeedInitializer implements ApplicationRunner {

    public static final String COMPLETED_MATCH_ID = "completed-ind-aus-0";

    private static final String[] AUS_BATTERS = {
            "T. Head", "M. Marsh", "S. Smith", "G. Maxwell", "J. Inglis", "M. Stoinis", "T. David", "P. Cummins", "M. Starc"
    };
    private static final String[] IND_BOWLERS = {
            "J. Bumrah", "A. Singh", "M. Siraj", "H. Pandya", "K. Yadav", "A. Patel"
    };
    private static final String[] IND_BATTERS = {
            "R. Sharma", "S. Gill", "V. Kohli", "S. Yadav", "H. Pandya", "R. Jadeja", "K. L. Rahul"
    };
    private static final String[] AUS_BOWLERS = {
            "M. Starc", "J. Hazlewood", "P. Cummins", "A. Zampa", "M. Stoinis", "G. Maxwell"
    };
    private static final String[] DISMISSALS = {"caught", "bowled", "lbw", "caught", "caught"};

    // Exact per-over total runs (sum = 180 across 20 overs: PP 51, Middle 73, Death 56)
    private static final int[] INN1_OVER_RUNS = {
            6, 9, 11, 7, 10, 8,
            5, 6, 9, 12, 8, 6, 11, 7, 9,
            10, 14, 8, 12, 12
    };
    private static final Set<Integer> INN1_WICKET_OVERS = Set.of(3, 7, 11, 14, 17, 19, 20);
    private static final Set<Integer> INN1_WIDE_OVERS = Set.of(4, 9, 15, 19);

    // Exact per-over total runs (overs 1-19 = 177, over 20 = 7 off 3 legal balls -> total = 184)
    private static final int[] INN2_OVER_RUNS = {
            8, 10, 6, 12, 9, 11,
            7, 8, 11, 6, 9, 10, 8, 12, 7,
            9, 13, 10, 11, 7
    };
    private static final Set<Integer> INN2_WICKET_OVERS = Set.of(4, 8, 12, 16, 18);
    private static final Set<Integer> INN2_WIDE_OVERS = Set.of(5, 10, 14, 18);

    private static final double[] ZONE_ANGLES = {280.0, 325.0, 225.0, 185.0, 95.0, 138.0, 8.0, 48.0};

    private final MatchRepository matchRepository;
    private final BallRepository ballRepository;
    private final AiSummaryRepository summaryRepository;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Optional<Match> opt = matchRepository.findById(COMPLETED_MATCH_ID);
        if (opt.isEmpty()) {
            return;
        }
        Match match = opt.get();
        if (match.getStatus() != MatchStatus.COMPLETED) {
            return;
        }

        if (ballRepository.findMaxSeqByMatchId(COMPLETED_MATCH_ID) > 0) {
            ensureSummariesExist(match);
            return;
        }

        // Align batting-first team order with result "IND won by 5 wickets (3 balls left)"
        match.setTeamA("AUS");
        match.setTeamB("IND");
        match.setCurrentInnings(2);
        match.setFirstInningsScore(180);
        match.setTarget(181);
        match.setCurrentScore(184);
        match.setWickets(5);
        match.setLegalBalls(117);
        match.setMaxOvers(20);
        match.setResultText("IND won by 5 wickets (3 balls left)");
        match.setCurrentStriker("R. Jadeja");
        match.setCurrentNonStriker("H. Pandya");
        match.setCurrentBowler("M. Starc");
        matchRepository.save(match);

        Instant baseTime = match.getMatchDate() != null
                ? match.getMatchDate().minus(3, ChronoUnit.HOURS)
                : Instant.now().minus(1, ChronoUnit.DAYS);

        List<Ball> allBalls = new ArrayList<>(260);
        long[] seqRef = {1L};

        int inn1Runs = appendInningsBalls(
                allBalls, seqRef, 1,
                AUS_BATTERS, IND_BOWLERS,
                INN1_OVER_RUNS, INN1_WICKET_OVERS, INN1_WIDE_OVERS,
                20, 6, baseTime, 11
        );
        int inn2Runs = appendInningsBalls(
                allBalls, seqRef, 2,
                IND_BATTERS, AUS_BOWLERS,
                INN2_OVER_RUNS, INN2_WICKET_OVERS, INN2_WIDE_OVERS,
                20, 3, baseTime.plus(100, ChronoUnit.MINUTES), 37
        );

        ballRepository.saveAll(allBalls);
        if (inn1Runs != 180 || inn2Runs != 184) {
            throw new IllegalStateException("Seeded completed match totals mismatch: inn1=" + inn1Runs + ", inn2=" + inn2Runs);
        }
        ensureSummariesExist(match, allBalls);
        log.info("Seeded historical completed match {} — Inn1: {} runs, Inn2: {} runs ({} deliveries)",
                COMPLETED_MATCH_ID, inn1Runs, inn2Runs, allBalls.size());
    }

    private int appendInningsBalls(
            List<Ball> out,
            long[] seqRef,
            int innings,
            String[] batters,
            String[] bowlers,
            int[] overTargets,
            Set<Integer> wicketOvers,
            Set<Integer> wideOvers,
            int totalOvers,
            int lastOverLegalBalls,
            Instant startTime,
            int seedOffset
    ) {
        int strikerIdx = 0;
        int nonStrikerIdx = 1;
        int nextBatterIdx = 2;
        int totalRunsScored = 0;
        int elapsedSeconds = 0;

        for (int ov = 1; ov <= totalOvers; ov++) {
            int legalInOver = (ov == totalOvers) ? lastOverLegalBalls : 6;
            boolean hasWicket = wicketOvers.contains(ov);
            boolean hasWide = wideOvers.contains(ov) && ov < totalOvers;
            int targetOverRuns = overTargets[ov - 1];
            int batterTarget = hasWide ? Math.max(0, targetOverRuns - 1) : targetOverRuns;

            String bowler = bowlers[(ov - 1) % bowlers.length];

            int wicketBallIdx = hasWicket ? Math.min(legalInOver - 1, (ov % 3 == 0 ? 4 : 2)) : -1;

            int[] legalRuns;
            if (ov == 20 && innings == 2 && legalInOver == 3 && batterTarget == 7) {
                // Iconic finish: single, two, winning FOUR on 19.3
                legalRuns = new int[]{1, 2, 4};
            } else {
                legalRuns = distributeRuns(batterTarget, legalInOver, wicketBallIdx, ov + seedOffset);
            }

            if (hasWide) {
                double[] shot = synthCoords(ov * 13 + seedOffset, 0, false);
                out.add(Ball.builder()
                        .matchId(COMPLETED_MATCH_ID)
                        .seq(seqRef[0]++)
                        .innings(innings)
                        .over(ov)
                        .ball(1)
                        .batsman(batters[strikerIdx])
                        .nonStriker(batters[nonStrikerIdx])
                        .bowler(bowler)
                        .runs(0)
                        .extras(1)
                        .extraType(ExtraType.WIDE)
                        .legal(false)
                        .wicket(false)
                        .pitchX(shot[0])
                        .pitchY(shot[1])
                        .undone(false)
                        .commentarySource("INSTANT")
                        .commentary("Wide ball down the leg side from " + bowler + ".")
                        .createdAt(startTime.plusSeconds(elapsedSeconds))
                        .build());
                totalRunsScored += 1;
                elapsedSeconds += 25;
            }

            for (int b = 0; b < legalInOver; b++) {
                boolean isWicket = (b == wicketBallIdx);
                int r = isWicket ? 0 : legalRuns[b];
                double[] shot = synthCoords((ov * 17) + (b * 7) + seedOffset, r, isWicket);
                String dismissal = isWicket ? DISMISSALS[(ov + b) % DISMISSALS.length] : null;
                String comm = buildCommentary(batters[strikerIdx], bowler, r, isWicket, dismissal, innings == 2 && ov == 20 && b == 2);

                out.add(Ball.builder()
                        .matchId(COMPLETED_MATCH_ID)
                        .seq(seqRef[0]++)
                        .innings(innings)
                        .over(ov)
                        .ball(b + 1)
                        .batsman(batters[strikerIdx])
                        .nonStriker(batters[nonStrikerIdx])
                        .bowler(bowler)
                        .runs(r)
                        .extras(0)
                        .legal(true)
                        .wicket(isWicket)
                        .dismissalType(dismissal)
                        .pitchX(shot[0])
                        .pitchY(shot[1])
                        .wagonAngle(r > 0 || isWicket ? shot[2] : null)
                        .wagonDistance(r > 0 || isWicket ? shot[3] : null)
                        .undone(false)
                        .commentarySource("INSTANT")
                        .commentary(comm)
                        .createdAt(startTime.plusSeconds(elapsedSeconds))
                        .build());

                totalRunsScored += r;
                elapsedSeconds += 30;

                if (isWicket && nextBatterIdx < batters.length) {
                    strikerIdx = nextBatterIdx++;
                } else if (r % 2 == 1) {
                    int tmp = strikerIdx;
                    strikerIdx = nonStrikerIdx;
                    nonStrikerIdx = tmp;
                }
            }

            // End of over strike swap
            int tmp = strikerIdx;
            strikerIdx = nonStrikerIdx;
            nonStrikerIdx = tmp;
        }
        return totalRunsScored;
    }

    private int[] distributeRuns(int targetRuns, int legalCount, int wicketBallIdx, int seed) {
        int[] runs = new int[legalCount];
        int remaining = targetRuns;

        // Seed realistic boundaries first when total allows
        int idx = 0;
        if (remaining >= 10 && legalCount >= 6) {
            int pos = (seed % 2 == 0) ? 1 : 3;
            if (pos == wicketBallIdx) pos = (pos + 1) % legalCount;
            if (remaining >= 12 && seed % 3 == 0) {
                runs[pos] = 6;
                remaining -= 6;
            } else {
                runs[pos] = 4;
                remaining -= 4;
            }
        }
        if (remaining >= 6 && legalCount >= 6) {
            int pos = 5;
            if (pos == wicketBallIdx) pos = 4;
            if (runs[pos] == 0) {
                runs[pos] = 4;
                remaining -= 4;
            }
        }

        // Fill remaining runs across non-wicket slots without exceeding 6 per ball
        int guard = 0;
        while (remaining > 0 && guard < 200) {
            int pos = (idx + seed) % legalCount;
            idx++;
            guard++;
            if (pos == wicketBallIdx || runs[pos] >= 6) continue;
            int add = Math.min(remaining, runs[pos] == 0 && remaining >= 2 ? 2 : 1);
            if (runs[pos] + add <= 6) {
                runs[pos] += add;
                remaining -= add;
            }
        }
        if (remaining != 0) {
            throw new IllegalStateException("Could not distribute all runs: remaining=" + remaining + ", target=" + targetRuns);
        }
        return runs;
    }

    private double[] synthCoords(int seed, int runs, boolean isWicket) {
        int s = Math.abs(seed);
        double pitchX = round2(0.28 + ((s * 19) % 45) / 100.0);
        double pitchY = switch (s % 4) {
            case 0 -> round2(0.12 + (s % 10) / 100.0); // Yorker
            case 1 -> round2(0.30 + (s % 14) / 100.0); // Full
            case 2 -> round2(0.54 + (s % 14) / 100.0); // Good
            default -> round2(0.76 + (s % 14) / 100.0); // Short
        };
        double baseAngle = ZONE_ANGLES[s % ZONE_ANGLES.length];
        double wagonAngle = round1((baseAngle + ((s * 7) % 24) - 12 + 360) % 360);
        double wagonDist = isWicket
                ? 0.42
                : runs == 6 ? 0.96 : runs == 4 ? 0.88 : runs == 3 ? 0.72 : runs == 2 ? 0.58 : 0.40;
        return new double[]{pitchX, pitchY, wagonAngle, wagonDist};
    }

    private String buildCommentary(String batter, String bowler, int runs, boolean isWicket, String dismissal, boolean winningShot) {
        if (winningShot) {
            return batter + " crunches " + bowler + " through cover for FOUR — India seal a thrilling 5-wicket win!";
        }
        if (isWicket) {
            return "WICKET! " + bowler + " strikes — " + batter + " departs (" + dismissal + ")!";
        }
        return switch (runs) {
            case 6 -> "MASSIVE SIX! " + batter + " launches " + bowler + " deep into the stands!";
            case 4 -> "FOUR! Crisp timing from " + batter + " off " + bowler + " to the rope.";
            case 3 -> "Superb running — three taken by " + batter + " off " + bowler + ".";
            case 2 -> batter + " nudges " + bowler + " into the gap for a quick couple.";
            case 1 -> "Smart single rotated by " + batter + " against " + bowler + ".";
            default -> "Tight delivery from " + bowler + ", well defended by " + batter + ".";
        };
    }

    private void ensureSummariesExist(Match match) {
        List<Ball> balls = ballRepository.findByMatchIdAndUndoneFalseOrderBySeqAsc(match.getId());
        if (!balls.isEmpty()) {
            ensureSummariesExist(match, balls);
        }
    }

    private void ensureSummariesExist(Match match, List<Ball> allBalls) {
        saveInningsSummaryIfMissing(match, 1, "AUS", "IND", allBalls);
        saveInningsSummaryIfMissing(match, 2, "IND", "AUS", allBalls);
        saveRecapIfMissing(match, allBalls);
    }

    private void saveInningsSummaryIfMissing(Match match, int innings, String batting, String bowling, List<Ball> allBalls) {
        if (summaryRepository.findByMatchIdAndInningsAndSummaryType(match.getId(), innings, "INNINGS_SUMMARY").isPresent()) {
            return;
        }
        List<Ball> innBalls = allBalls.stream().filter(b -> b.getInnings() == innings).toList();
        if (innBalls.isEmpty()) return;

        int runs = innBalls.stream().mapToInt(b -> b.getRuns() + b.getExtras()).sum();
        int wkts = (int) innBalls.stream().filter(Ball::isWicket).count();
        int legal = (int) innBalls.stream().filter(Ball::isLegal).count();
        String overs = CricketMath.formatOvers(legal);
        double rr = CricketMath.calculateRunRate(runs, legal);

        String topBat = computeTopBatter(innBalls);
        String topBowl = computeTopBowler(innBalls);
        String id = UUID.randomUUID().toString();

        AiSummaryDto dto = new AiSummaryDto(
                id, match.getId(), innings, "INNINGS_SUMMARY", "DETERMINISTIC",
                batting + " Innings " + innings + " Wrap — " + runs + "/" + wkts,
                List.of(
                        batting + " posted " + runs + "/" + wkts + " in " + overs + " overs (RR " + String.format("%.2f", rr) + ").",
                        "Top batter: " + topBat,
                        "Best bowler: " + topBowl
                ),
                topBat, topBowl,
                "Balanced batting partnerships across powerplay and middle overs.",
                "Key breakthroughs slowed scoring momentum in the closing phase.",
                batting + " compiled " + runs + "/" + wkts + " (" + overs + " ov) against " + bowling + ". Led by " + topBat + " and countered by " + topBowl + ".",
                null, Instant.now()
        );
        persistSummary(id, match.getId(), innings, "INNINGS_SUMMARY", dto);
    }

    private void saveRecapIfMissing(Match match, List<Ball> allBalls) {
        if (summaryRepository.findByMatchIdAndInningsAndSummaryType(match.getId(), 2, "MATCH_RECAP").isPresent()) {
            return;
        }
        String topBat = computeTopBatter(allBalls);
        String topBowl = computeTopBowler(allBalls);
        String result = match.getResultText() != null ? match.getResultText() : "Match completed.";
        String id = UUID.randomUUID().toString();

        AiSummaryDto dto = new AiSummaryDto(
                id, match.getId(), 2, "MATCH_RECAP", "DETERMINISTIC",
                "Match Recap — " + result,
                List.of(
                        result,
                        "Top batter of the match: " + topBat,
                        "Top bowler of the match: " + topBowl
                ),
                topBat, topBowl,
                "India paced the chase steadily across all 3 phases.",
                "Winning boundary on 19.3 sealed a 5-wicket victory with 3 balls remaining.",
                "AUS posted 180/7 in 20.0 overs before IND chased down 184/5 in 19.3 overs. " + result,
                result, Instant.now()
        );
        persistSummary(id, match.getId(), 2, "MATCH_RECAP", dto);
    }

    private void persistSummary(String id, String matchId, int innings, String type, AiSummaryDto dto) {
        try {
            summaryRepository.save(AiSummary.builder()
                    .id(id)
                    .matchId(matchId)
                    .innings(innings)
                    .summaryType(type)
                    .contentJson(objectMapper.writeValueAsString(dto))
                    .provider("DETERMINISTIC")
                    .build());
        } catch (Exception ex) {
            log.warn("Could not persist summary for match={} inn={}: {}", matchId, innings, ex.getMessage());
        }
    }

    private String computeTopBatter(List<Ball> balls) {
        Map<String, int[]> map = new HashMap<>();
        for (Ball b : balls) {
            int[] arr = map.computeIfAbsent(b.getBatsman(), k -> new int[]{0, 0});
            arr[0] += b.getRuns();
            if (b.getExtraType() != ExtraType.WIDE) arr[1]++;
        }
        return map.entrySet().stream()
                .max(Comparator.comparingInt(e -> e.getValue()[0]))
                .map(e -> e.getKey() + " — " + e.getValue()[0] + " (" + e.getValue()[1] + ")")
                .orElse("N/A");
    }

    private String computeTopBowler(List<Ball> balls) {
        Map<String, int[]> map = new HashMap<>();
        for (Ball b : balls) {
            int[] arr = map.computeIfAbsent(b.getBowler(), k -> new int[]{0, 0});
            if (b.isWicket()) arr[0]++;
            arr[1] += b.getRuns() + b.getExtras();
        }
        return map.entrySet().stream()
                .max(Comparator.comparingInt((Map.Entry<String, int[]> e) -> e.getValue()[0])
                        .thenComparingInt(e -> -e.getValue()[1]))
                .map(e -> e.getKey() + " — " + e.getValue()[0] + "/" + e.getValue()[1])
                .orElse("N/A");
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
