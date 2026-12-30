package com.krikbuzz.live.service.impl;

import com.krikbuzz.live.dto.match.MatchAnalyticsDto;
import com.krikbuzz.live.dto.match.MatchAnalyticsDto.*;
import com.krikbuzz.live.dto.match.MatchSummaryDto;
import com.krikbuzz.live.dto.match.ScorecardDto;
import com.krikbuzz.live.dto.match.ScorecardDto.*;
import com.krikbuzz.live.dto.match.SeriesDto;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.ExtraType;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.entity.MatchStatus;
import com.krikbuzz.live.entity.Prediction;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.repository.MatchRepository;
import com.krikbuzz.live.repository.PredictionRepository;
import com.krikbuzz.live.service.MatchAnalyticsService;
import com.krikbuzz.live.service.MatchService;
import com.krikbuzz.live.util.CricketMath;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
@RequiredArgsConstructor
public class MatchAnalyticsServiceImpl implements MatchAnalyticsService {

    private final MatchService matchService;
    private final MatchRepository matchRepository;
    private final BallRepository ballRepository;
    private final PredictionRepository predictionRepository;

    @Override
    @Transactional(readOnly = true)
    public ScorecardDto getScorecard(String matchId) {
        Match match = matchService.getMatchOrThrow(matchId);
        List<Ball> activeBalls;
        if (match.getStatus() == MatchStatus.COMPLETED) {
            activeBalls = ballRepository.findByMatchIdAndUndoneFalseOrderBySeqAsc(matchId);
        } else {
            List<Ball> recentDesc = ballRepository.findTop180ByMatchIdAndUndoneFalseOrderBySeqDesc(matchId);
            activeBalls = extractCurrentCycleBalls(recentDesc);
        }

        Map<Integer, List<Ball>> byInnings = new TreeMap<>();
        for (Ball b : activeBalls) {
            byInnings.computeIfAbsent(b.getInnings(), k -> new ArrayList<>()).add(b);
        }

        List<InningsScorecardDto> inningsList = new ArrayList<>();
        if (byInnings.isEmpty()) {
            inningsList.add(buildEmptyInnings(match, 1));
        } else {
            for (Map.Entry<Integer, List<Ball>> entry : byInnings.entrySet()) {
                inningsList.add(buildInningsScorecard(match, entry.getKey(), entry.getValue()));
            }
        }

        return new ScorecardDto(match.getId(), match.getCurrentInnings(), inningsList);
    }

    @Override
    @Transactional(readOnly = true)
    public MatchAnalyticsDto getAnalytics(String matchId) {
        Match match = matchService.getMatchOrThrow(matchId);
        List<Ball> activeBalls;
        if (match.getStatus() == MatchStatus.COMPLETED) {
            activeBalls = ballRepository.findByMatchIdAndUndoneFalseOrderBySeqAsc(matchId);
        } else {
            List<Ball> recentDesc = ballRepository.findTop180ByMatchIdAndUndoneFalseOrderBySeqDesc(matchId);
            activeBalls = extractCurrentCycleBalls(recentDesc);
        }

        List<Ball> inn1 = activeBalls.stream().filter(b -> b.getInnings() == 1).toList();
        List<Ball> inn2 = activeBalls.stream().filter(b -> b.getInnings() == 2).toList();

        List<OverPointDto> overs1 = buildOverSeries(inn1);
        List<OverPointDto> overs2 = buildOverSeries(inn2);
        List<BallProgressDto> prog1 = buildBallProgress(inn1);
        List<BallProgressDto> prog2 = buildBallProgress(inn2);

        // Highest & lowest scoring overs across innings
        OverSummaryHighlightDto highest = null;
        OverSummaryHighlightDto lowest = null;
        for (OverPointDto o : overs1) {
            if (highest == null || o.runs() > highest.runs()) highest = new OverSummaryHighlightDto(1, o.overNumber(), o.runs(), o.wickets());
            if (lowest == null || o.runs() < lowest.runs()) lowest = new OverSummaryHighlightDto(1, o.overNumber(), o.runs(), o.wickets());
        }
        for (OverPointDto o : overs2) {
            if (highest == null || o.runs() > highest.runs()) highest = new OverSummaryHighlightDto(2, o.overNumber(), o.runs(), o.wickets());
            if (lowest == null || o.runs() < lowest.runs()) lowest = new OverSummaryHighlightDto(2, o.overNumber(), o.runs(), o.wickets());
        }

        // Totals & Average Run Rate
        int totalRuns = activeBalls.stream().mapToInt(b -> b.getRuns() + b.getExtras()).sum();
        int totalLegal = (int) activeBalls.stream().filter(Ball::isLegal).count();
        int totalBoundaries = (int) activeBalls.stream().filter(b -> b.getRuns() == 4).count();
        int totalSixes = (int) activeBalls.stream().filter(b -> b.getRuns() == 6).count();
        int totalExtras = activeBalls.stream().mapToInt(Ball::getExtras).sum();
        double averageRR = CricketMath.calculateRunRate(totalRuns, totalLegal);

        // Phase Breakdown (Powerplay 1-6, Middle 7-15, Death 16-20)
        List<PhaseStatDto> phaseStats = buildPhaseStats(activeBalls);

        // Wicket timeline
        List<WicketEventDto> wicketTimeline = new ArrayList<>();
        int score1 = 0, score2 = 0;
        for (Ball b : activeBalls) {
            if (b.getInnings() == 1) score1 += b.getRuns() + b.getExtras();
            else score2 += b.getRuns() + b.getExtras();
            if (b.isWicket()) {
                wicketTimeline.add(new WicketEventDto(
                        b.getSeq(),
                        b.getInnings(),
                        (Math.max(0, b.getOver() - 1)) + "." + b.getBall(),
                        b.getBatsman(),
                        b.getBowler(),
                        b.getDismissalType() != null ? b.getDismissalType() : "out",
                        b.getInnings() == 1 ? score1 : score2
                ));
            }
        }

        // Player of the Match (deterministic impact formula from stored deliveries)
        PlayerOfMatchDto potm = computePlayerOfMatch(activeBalls);

        int nextBaseOver = (match.getLegalBalls() / 6) + 1;
        boolean hasCurrentBall = ballRepository.existsByMatchIdAndInningsAndOverAndUndoneFalse(
                matchId, match.getCurrentInnings(), nextBaseOver
        );
        int upcomingOver = CricketMath.upcomingPredictableOver(match.getLegalBalls(), hasCurrentBall);

        List<Prediction> upcomingPreds = predictionRepository.findByMatchIdAndInningsAndOver(
                matchId, match.getCurrentInnings(), upcomingOver
        );
        int low = 0, med = 0, high = 0;
        for (Prediction p : upcomingPreds) {
            if (p.getBucket() == null) continue;
            switch (p.getBucket()) {
                case "0-5" -> low++;
                case "6-10" -> med++;
                case "11+" -> high++;
                default -> {}
            }
        }
        int totalVotes = low + med + high;
        PredictionDistributionDto dist = new PredictionDistributionDto(
                match.getCurrentInnings(), upcomingOver, totalVotes,
                low, med, high,
                pct(low, totalVotes), pct(med, totalVotes), pct(high, totalVotes)
        );

        // Pitch map length analysis + 8-zone wagon wheel distribution
        List<Ball> shotBalls = activeBalls.stream()
                .filter(b -> b.getPitchX() != null || b.getWagonAngle() != null)
                .toList();
        List<ShotPointDto> shots = shotBalls.stream()
                .skip(Math.max(0, shotBalls.size() - 80))
                .map(b -> new ShotPointDto(
                        b.getSeq(), b.getInnings(), b.getRuns(), b.isWicket(),
                        b.getBatsman(), b.getBowler(),
                        Math.max(0, b.getOver() - 1) + "." + b.getBall(),
                        b.getPitchX(), b.getPitchY(),
                        b.getWagonAngle(), b.getWagonDistance(),
                        b.getWagonAngle() != null ? zoneFromAngle(b.getWagonAngle()) : null
                ))
                .toList();

        List<LineLengthStatDto> pitchAnalysis = buildPitchAnalysis(activeBalls);
        List<FieldZoneStatDto> fieldZones = buildFieldZoneStats(activeBalls);

        return new MatchAnalyticsDto(
                match.getId(),
                "SIMULATED_DEMO",
                potm,
                computeWinProbability(match),
                overs1, overs2, prog1, prog2,
                highest, lowest, phaseStats,
                averageRR, totalBoundaries, totalSixes, totalExtras,
                wicketTimeline, dist, shots, pitchAnalysis, fieldZones
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<SeriesDto> listSeries() {
        List<Match> all = matchRepository.findAllByOrderByCreatedAtDesc();
        Map<String, List<MatchSummaryDto>> grouped = new LinkedHashMap<>();
        for (Match m : all) {
            String seriesName = (m.getSeriesName() != null && !m.getSeriesName().isBlank())
                    ? m.getSeriesName() : "Krikbuzz Live Specials";
            MatchSummaryDto dto = new MatchSummaryDto(
                    m.getId(), m.getTitle(), m.getTeamA(), m.getTeamB(), m.getStatus().name(),
                    m.getCurrentInnings(), m.getCurrentScore(), m.getWickets(), m.getLegalBalls(),
                    CricketMath.formatOvers(m.getLegalBalls()),
                    CricketMath.calculateRunRate(m.getCurrentScore(), m.getLegalBalls()),
                    m.getTarget(), m.getMaxOvers(), m.getSeriesName(), m.getVenue(),
                    m.getMatchDate(), m.getResultText(), m.getCreatedAt()
            );
            grouped.computeIfAbsent(seriesName, k -> new ArrayList<>()).add(dto);
        }

        List<SeriesDto> series = new ArrayList<>();
        grouped.forEach((name, list) -> {
            int live = (int) list.stream().filter(x -> "LIVE".equals(x.status())).count();
            int upcoming = (int) list.stream().filter(x -> "UPCOMING".equals(x.status())).count();
            int completed = (int) list.stream().filter(x -> "COMPLETED".equals(x.status())).count();
            series.add(new SeriesDto(name, list.size(), live, upcoming, completed, list));
        });
        return series;
    }

    private List<BallProgressDto> buildBallProgress(List<Ball> balls) {
        List<BallProgressDto> list = new ArrayList<>(balls.size());
        int cum = 0;
        for (Ball b : balls) {
            int onBall = b.getRuns() + b.getExtras();
            cum += onBall;
            list.add(new BallProgressDto(
                    b.getSeq(),
                    Math.max(0, b.getOver() - 1) + "." + b.getBall(),
                    cum, onBall, b.isWicket(), b.getBatsman()
            ));
        }
        return list;
    }

    private List<PhaseStatDto> buildPhaseStats(List<Ball> balls) {
        int[][] buckets = new int[3][3]; // [runs, wickets, legalBalls]
        for (Ball b : balls) {
            int idx = b.getOver() <= 6 ? 0 : (b.getOver() <= 15 ? 1 : 2);
            buckets[idx][0] += b.getRuns() + b.getExtras();
            if (b.isWicket()) buckets[idx][1]++;
            if (b.isLegal()) buckets[idx][2]++;
        }
        return List.of(
                new PhaseStatDto("Powerplay", "1–6", buckets[0][0], buckets[0][1], CricketMath.calculateRunRate(buckets[0][0], buckets[0][2])),
                new PhaseStatDto("Middle", "7–15", buckets[1][0], buckets[1][1], CricketMath.calculateRunRate(buckets[1][0], buckets[1][2])),
                new PhaseStatDto("Death", "16–20", buckets[2][0], buckets[2][1], CricketMath.calculateRunRate(buckets[2][0], buckets[2][2]))
        );
    }

    private List<LineLengthStatDto> buildPitchAnalysis(List<Ball> balls) {
        String[] labels = {"Yorker", "Full", "Good", "Short"};
        int[][] counts = new int[4][4]; // [balls, runs, wickets, boundaries]
        for (Ball b : balls) {
            if (b.getPitchY() == null) continue;
            double y = b.getPitchY();
            int idx = y < 0.25 ? 0 : (y < 0.49 ? 1 : (y < 0.73 ? 2 : 3));
            counts[idx][0]++;
            counts[idx][1] += b.getRuns() + b.getExtras();
            if (b.isWicket()) counts[idx][2]++;
            if (b.getRuns() >= 4) counts[idx][3]++;
        }
        List<LineLengthStatDto> result = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            result.add(new LineLengthStatDto(labels[i], counts[i][0], counts[i][1], counts[i][2], counts[i][3]));
        }
        return result;
    }

    private List<FieldZoneStatDto> buildFieldZoneStats(List<Ball> balls) {
        String[] order = {"Straight", "Long-Off", "Extra Cover", "Point", "Fine Leg", "Square Leg", "Mid-Wicket", "Long-On"};
        Map<String, int[]> map = new LinkedHashMap<>();
        for (String z : order) map.put(z, new int[]{0, 0, 0, 0});
        for (Ball b : balls) {
            if (b.getWagonAngle() == null || b.getRuns() <= 0) continue;
            String z = zoneFromAngle(b.getWagonAngle());
            int[] arr = map.get(z);
            arr[0]++;
            arr[1] += b.getRuns();
            if (b.getRuns() == 4) arr[2]++;
            if (b.getRuns() == 6) arr[3]++;
        }
        List<FieldZoneStatDto> out = new ArrayList<>();
        map.forEach((z, a) -> out.add(new FieldZoneStatDto(z, a[0], a[1], a[2], a[3])));
        return out;
    }

    private String zoneFromAngle(double angle) {
        double a = ((angle % 360) + 360) % 360;
        if (a >= 337.5 || a < 22.5) return "Mid-Wicket";
        if (a < 67.5) return "Long-On";
        if (a < 112.5) return "Fine Leg";
        if (a < 157.5) return "Square Leg";
        if (a < 202.5) return "Point";
        if (a < 247.5) return "Extra Cover";
        if (a < 292.5) return "Straight";
        return "Long-Off";
    }

    private PlayerOfMatchDto computePlayerOfMatch(List<Ball> balls) {
        if (balls.isEmpty()) return null;
        Map<String, int[]> stats = new HashMap<>(); // [batRuns, batBalls, bowlWkts, bowlRuns]
        for (Ball b : balls) {
            int[] bt = stats.computeIfAbsent(b.getBatsman(), k -> new int[]{0, 0, 0, 0});
            bt[0] += b.getRuns();
            if (b.getExtraType() != ExtraType.WIDE) bt[1]++;
            int[] bw = stats.computeIfAbsent(b.getBowler(), k -> new int[]{0, 0, 0, 0});
            if (b.isWicket()) bw[2]++;
            bw[3] += b.getRuns() + b.getExtras();
        }
        String bestName = null;
        int bestImpact = -1;
        String bestSummary = "";
        for (Map.Entry<String, int[]> e : stats.entrySet()) {
            int[] s = e.getValue();
            int impact = s[0] + (s[2] * 25);
            if (impact > bestImpact) {
                bestImpact = impact;
                bestName = e.getKey();
                if (s[2] > 0 && s[0] > 0) bestSummary = s[0] + " (" + s[1] + ") & " + s[2] + " wkt(s)";
                else if (s[2] > 0) bestSummary = s[2] + "/" + s[3] + " bowling";
                else bestSummary = s[0] + " runs (" + s[1] + " balls)";
            }
        }
        return bestName != null ? new PlayerOfMatchDto(bestName, bestSummary, bestImpact) : null;
    }

    private WinProbabilityDto computeWinProbability(Match match) {
        double teamAProb = 50.0;
        String basis;

        if (match.getCurrentInnings() == 1) {
            double crr = CricketMath.calculateRunRate(match.getCurrentScore(), match.getLegalBalls());
            double wicketsInHand = 10 - match.getWickets();
            double parBoost = (crr - 7.8) * 4.5 + (wicketsInHand - 6.5) * 2.8;
            teamAProb = clamp(50.0 + parBoost, 15.0, 88.0);
            basis = "Calculated estimate from 1st-innings run rate & wickets in hand";
        } else if (match.getTarget() != null) {
            int runsNeeded = Math.max(0, match.getTarget() - match.getCurrentScore());
            int ballsRem = Math.max(0, match.getMaxOvers() * 6 - match.getLegalBalls());
            int wicketsInHand = 10 - match.getWickets();
            if (runsNeeded == 0) {
                teamAProb = 0.0;
                basis = "Target achieved by " + match.getTeamB();
            } else if (wicketsInHand <= 0 || ballsRem <= 0) {
                teamAProb = 100.0;
                basis = match.getTeamA() + " defended the target";
            } else {
                double rrr = (runsNeeded * 6.0) / ballsRem;
                double crr = CricketMath.calculateRunRate(match.getCurrentScore(), match.getLegalBalls());
                double chaseScore = (crr - rrr) * 6.5 + (wicketsInHand - 5) * 4.0 + (ballsRem > 30 ? 3 : -2);
                double teamBProb = clamp(50.0 + chaseScore, 6.0, 94.0);
                teamAProb = 100.0 - teamBProb;
                basis = "Calculated estimate from required run rate, balls left & wickets in hand";
            }
        } else {
            basis = "Balanced pre-match model estimate";
        }

        double roundedA = round1(teamAProb);
        double roundedB = round1(100.0 - roundedA);
        return new WinProbabilityDto(match.getTeamA(), match.getTeamB(), roundedA, roundedB, basis);
    }

    private InningsScorecardDto buildEmptyInnings(Match match, int innings) {
        String batting = innings == 1 ? match.getTeamA() : match.getTeamB();
        String bowling = innings == 1 ? match.getTeamB() : match.getTeamA();
        return new InningsScorecardDto(
                innings, batting, bowling, 0, 0, 0, "0.0", 0.0,
                0, 0, 0, 0, 0,
                List.of(), List.of(),
                new PartnershipDto(match.getCurrentStriker(), match.getCurrentNonStriker(), 0, 0),
                List.of(), List.of()
        );
    }

    private InningsScorecardDto buildInningsScorecard(Match match, int innings, List<Ball> balls) {
        String batting = innings == 1 ? match.getTeamA() : match.getTeamB();
        String bowling = innings == 1 ? match.getTeamB() : match.getTeamA();

        int score = 0, wickets = 0, legalBalls = 0;
        int wides = 0, noBalls = 0, byes = 0, legByes = 0;

        Map<String, BatterAcc> batters = new LinkedHashMap<>();
        Map<String, BowlerAcc> bowlers = new LinkedHashMap<>();
        Map<Integer, OverAcc> overs = new TreeMap<>();
        List<FallOfWicketDto> fow = new ArrayList<>();

        int partnershipRuns = 0, partnershipBalls = 0;
        String lastStriker = match.getCurrentStriker();
        String lastNonStriker = match.getCurrentNonStriker();

        for (Ball b : balls) {
            int total = b.getRuns() + b.getExtras();
            score += total;
            if (b.isLegal()) legalBalls++;

            if (b.getExtraType() == ExtraType.WIDE) wides += b.getExtras();
            else if (b.getExtraType() == ExtraType.NO_BALL) noBalls += b.getExtras();
            else if (b.getExtraType() == ExtraType.BYE) byes += b.getExtras();
            else if (b.getExtraType() == ExtraType.LEG_BYE) legByes += b.getExtras();

            BatterAcc bt = batters.computeIfAbsent(b.getBatsman(), BatterAcc::new);
            bt.runs += b.getRuns();
            if (b.getExtraType() != ExtraType.WIDE) bt.balls++;
            if (b.getRuns() == 4) bt.fours++;
            if (b.getRuns() == 6) bt.sixes++;

            BowlerAcc bw = bowlers.computeIfAbsent(b.getBowler(), BowlerAcc::new);
            bw.runs += (b.getExtraType() == ExtraType.BYE || b.getExtraType() == ExtraType.LEG_BYE) ? 0 : total;
            if (b.isLegal()) bw.legalBalls++;
            if (b.isWicket()) bw.wickets++;

            OverAcc ov = overs.computeIfAbsent(b.getOver(), k -> new OverAcc(k, b.getBowler()));
            ov.runs += total;
            if (b.isLegal()) ov.legalBalls++;
            if (b.isWicket()) ov.wickets++;
            ov.balls.add(formatBallSymbol(b));

            partnershipRuns += total;
            if (b.isLegal()) partnershipBalls++;

            if (b.isWicket()) {
                wickets++;
                bt.out = true;
                bt.dismissal = (b.getDismissalType() != null ? b.getDismissalType() : "out") + " b " + b.getBowler();
                fow.add(new FallOfWicketDto(wickets, b.getBatsman(), score, Math.max(0, b.getOver() - 1) + "." + b.getBall()));
                partnershipRuns = 0;
                partnershipBalls = 0;
            }
            lastStriker = b.getBatsman();
            if (b.getNonStriker() != null) lastNonStriker = b.getNonStriker();
        }

        for (OverAcc ov : overs.values()) {
            if (ov.legalBalls == 6 && ov.runs == 0) {
                BowlerAcc bw = bowlers.get(ov.bowler);
                if (bw != null) bw.maidens++;
            }
        }

        final String strikerNow = innings == match.getCurrentInnings()
                ? (match.getCurrentStriker() != null ? match.getCurrentStriker() : lastStriker)
                : null;

        List<BatterLineDto> battingLines = batters.values().stream()
                .map(bt -> new BatterLineDto(
                        bt.name, bt.runs, bt.balls, bt.fours, bt.sixes,
                        bt.balls > 0 ? round1((bt.runs * 100.0) / bt.balls) : 0.0,
                        bt.out, bt.out ? bt.dismissal : "not out",
                        !bt.out && bt.name.equals(strikerNow)
                ))
                .toList();

        List<BowlerLineDto> bowlingLines = bowlers.values().stream()
                .map(bw -> new BowlerLineDto(
                        bw.name, CricketMath.formatOvers(bw.legalBalls),
                        bw.maidens, bw.runs, bw.wickets,
                        bw.legalBalls > 0 ? round2((bw.runs * 6.0) / bw.legalBalls) : 0.0
                ))
                .toList();

        List<OverSummaryDto> prevOvers = new ArrayList<>();
        List<OverAcc> sortedOvers = new ArrayList<>(overs.values());
        Collections.reverse(sortedOvers);
        for (OverAcc ov : sortedOvers.stream().limit(10).toList()) {
            prevOvers.add(new OverSummaryDto(ov.overNumber, ov.bowler, ov.runs, ov.wickets, ov.balls));
        }

        return new InningsScorecardDto(
                innings, batting, bowling, score, wickets, legalBalls,
                CricketMath.formatOvers(legalBalls),
                CricketMath.calculateRunRate(score, legalBalls),
                wides + noBalls + byes + legByes, wides, noBalls, byes, legByes,
                battingLines, bowlingLines,
                new PartnershipDto(lastStriker, lastNonStriker, partnershipRuns, partnershipBalls),
                fow, prevOvers
        );
    }

    /**
     * Isolate deliveries belonging to the current match cycle when a live demo match rolls over.
     * Input must be ordered newest-first (seq DESC); output is returned oldest-first (seq ASC).
     */
    private List<Ball> extractCurrentCycleBalls(List<Ball> recentDesc) {
        if (recentDesc.isEmpty()) {
            return List.of();
        }
        List<Ball> currentCycle = new ArrayList<>();
        Ball prev = null;
        for (Ball b : recentDesc) {
            if (prev != null && (b.getInnings() > prev.getInnings()
                    || (b.getInnings() == prev.getInnings() && b.getOver() > prev.getOver()))) {
                break;
            }
            currentCycle.add(b);
            prev = b;
        }
        Collections.reverse(currentCycle);
        return currentCycle;
    }

    private List<OverPointDto> buildOverSeries(List<Ball> balls) {
        Map<Integer, int[]> byOver = new TreeMap<>();
        for (Ball b : balls) {
            int[] arr = byOver.computeIfAbsent(b.getOver(), k -> new int[]{0, 0, 0});
            arr[0] += b.getRuns() + b.getExtras();
            if (b.isWicket()) arr[1]++;
            if (b.isLegal()) arr[2]++;
        }
        List<OverPointDto> out = new ArrayList<>();
        int cumRuns = 0;
        int cumLegal = 0;
        for (Map.Entry<Integer, int[]> e : byOver.entrySet()) {
            cumRuns += e.getValue()[0];
            cumLegal += e.getValue()[2];
            out.add(new OverPointDto(
                    e.getKey(), e.getValue()[0], cumRuns, e.getValue()[1],
                    CricketMath.calculateRunRate(cumRuns, Math.max(1, cumLegal))
            ));
        }
        return out;
    }

    private String formatBallSymbol(Ball b) {
        if (b.isWicket()) return "W";
        if (b.getExtraType() == ExtraType.WIDE) return b.getExtras() + "wd";
        if (b.getExtraType() == ExtraType.NO_BALL) return "nb";
        if (b.getExtraType() == ExtraType.BYE) return b.getExtras() + "b";
        if (b.getExtraType() == ExtraType.LEG_BYE) return b.getExtras() + "lb";
        return String.valueOf(b.getRuns());
    }

    private double pct(int part, int total) {
        return total > 0 ? round1((part * 100.0) / total) : 0.0;
    }

    private double clamp(double val, double min, double max) {
        return Math.max(min, Math.min(max, val));
    }

    private double round1(double val) {
        return BigDecimal.valueOf(val).setScale(1, RoundingMode.HALF_UP).doubleValue();
    }

    private double round2(double val) {
        return BigDecimal.valueOf(val).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    private static class BatterAcc {
        final String name;
        int runs, balls, fours, sixes;
        boolean out;
        String dismissal = "";
        BatterAcc(String name) { this.name = name; }
    }

    private static class BowlerAcc {
        final String name;
        int legalBalls, maidens, runs, wickets;
        BowlerAcc(String name) { this.name = name; }
    }

    private static class OverAcc {
        final int overNumber;
        final String bowler;
        int runs, wickets, legalBalls;
        final List<String> balls = new ArrayList<>();
        OverAcc(int overNumber, String bowler) { this.overNumber = overNumber; this.bowler = bowler; }
    }
}
