package com.krikbuzz.live.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.live.ai.AiClientRouter;
import com.krikbuzz.live.dto.ai.AiSummaryDto;
import com.krikbuzz.live.dto.ai.MatchInsightsDto;
import com.krikbuzz.live.dto.ai.MatchInsightsDto.InsightItemDto;
import com.krikbuzz.live.dto.match.ScorecardDto;
import com.krikbuzz.live.dto.match.ScorecardDto.BatterLineDto;
import com.krikbuzz.live.dto.match.ScorecardDto.BowlerLineDto;
import com.krikbuzz.live.dto.match.ScorecardDto.InningsScorecardDto;
import com.krikbuzz.live.entity.AiSummary;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.repository.AiSummaryRepository;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.service.AiInsightsService;
import com.krikbuzz.live.service.MatchAnalyticsService;
import com.krikbuzz.live.service.MatchService;
import com.krikbuzz.live.util.CricketMath;
import com.krikbuzz.live.websocket.MatchEventBroadcaster;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiInsightsServiceImpl implements AiInsightsService {

    private final MatchService matchService;
    private final MatchAnalyticsService analyticsService;
    private final BallRepository ballRepository;
    private final AiSummaryRepository summaryRepository;
    private final AiClientRouter aiClientRouter;
    private final MatchEventBroadcaster broadcaster;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional(readOnly = true)
    public MatchInsightsDto getMatchInsights(String matchId) {
        Match match = matchService.getMatchOrThrow(matchId);
        List<Ball> balls = ballRepository.findByMatchIdAndInningsAndUndoneFalseOrderBySeqAsc(
                matchId, match.getCurrentInnings()
        );

        int recentCount = Math.min(18, balls.size());
        List<Ball> recent = balls.subList(balls.size() - recentCount, balls.size());
        int recentRuns = recent.stream().mapToInt(b -> b.getRuns() + b.getExtras()).sum();
        long recentWickets = recent.stream().filter(Ball::isWicket).count();
        long recentBoundaries = recent.stream().filter(b -> b.getRuns() == 4 || b.getRuns() == 6).count();

        double crr = CricketMath.calculateRunRate(match.getCurrentScore(), match.getLegalBalls());
        Double rrr = match.getCurrentInnings() == 2 && match.getTarget() != null
                ? CricketMath.calculateRequiredRunRate(match.getTarget(), match.getCurrentScore(), match.getLegalBalls(), match.getMaxOvers())
                : null;

        Map<String, Object> calculatedStats = new LinkedHashMap<>();
        calculatedStats.put("battingTeam", match.getCurrentInnings() == 1 ? match.getTeamA() : match.getTeamB());
        calculatedStats.put("score", match.getCurrentScore() + "/" + match.getWickets());
        calculatedStats.put("overs", CricketMath.formatOvers(match.getLegalBalls()));
        calculatedStats.put("currentRunRate", crr);
        calculatedStats.put("requiredRunRate", rrr);
        calculatedStats.put("last18BallsRuns", recentRuns);
        calculatedStats.put("last18BallsWickets", recentWickets);
        calculatedStats.put("last18BallsBoundaries", recentBoundaries);

        String momentum = recentWickets >= 2
                ? "Bowling team on top after quick breakthroughs."
                : (recentRuns >= 28
                    ? "Strong batting acceleration in the recent phase."
                    : "Evenly poised contest with disciplined lines.");

        List<InsightItemDto> interpretations = List.of(
                new InsightItemDto(
                        "SITUATION",
                        "Match Context",
                        match.getCurrentInnings() == 2 && match.getTarget() != null
                                ? "Chasing " + match.getTarget() + " (" + Math.max(0, match.getTarget() - match.getCurrentScore()) + " needed). Estimate only; cricket momentum can swing fast."
                                : (match.getTeamA() + " setting a first-innings platform at " + String.format("%.2f", crr) + " RPO.")
                ),
                new InsightItemDto(
                        "MOMENTUM",
                        "Recent Phase (Last " + recentCount + " deliveries)",
                        recentRuns + " runs, " + recentWickets + " wicket(s), " + recentBoundaries + " boundary(s). " + momentum
                ),
                new InsightItemDto(
                        "BOWLING",
                        "Pressure Check",
                        recentWickets > 0
                                ? "Wickets have slowed scoring tempo; defending side creating dot-ball pressure."
                                : "Bowlers need a breakthrough to curb boundary flow in the upcoming overs."
                ),
                new InsightItemDto(
                        "TREND",
                        "Scoring Trend",
                        recentCount >= 6 && (recentRuns * 6.0 / Math.max(1, recentCount)) > crr
                                ? "Run rate is trending UP relative to the innings average."
                                : "Scoring rate is holding steady or dipping slightly below the innings average."
                )
        );

        return new MatchInsightsDto(match.getId(), aiClientRouter.activeProvider(), calculatedStats, interpretations);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AiSummaryDto> getSummaries(String matchId) {
        matchService.getMatchOrThrow(matchId);
        return summaryRepository.findByMatchIdOrderByInningsAscCreatedAtDesc(matchId).stream()
                .map(s -> {
                    try {
                        return objectMapper.readValue(s.getContentJson(), AiSummaryDto.class);
                    } catch (Exception ex) {
                        return null;
                    }
                })
                .filter(Objects::nonNull)
                .toList();
    }

    @Override
    @Async("aiCommentaryExecutor")
    @Transactional
    public void generateInningsSummaryAsync(String matchId, int innings) {
        if (summaryRepository.findByMatchIdAndInningsAndSummaryType(matchId, innings, "INNINGS_SUMMARY").isPresent()) {
            return;
        }
        try {
            ScorecardDto sc = analyticsService.getScorecard(matchId);
            InningsScorecardDto inn = sc.innings().stream()
                    .filter(i -> i.innings() == innings)
                    .findFirst().orElse(null);
            if (inn == null) return;

            BatterLineDto bestBat = inn.batting().stream()
                    .max(Comparator.comparingInt(BatterLineDto::runs)).orElse(null);
            BowlerLineDto bestBowl = inn.bowling().stream()
                    .max(Comparator.comparingInt(BowlerLineDto::wickets)
                            .thenComparingDouble(b -> -b.economy())).orElse(null);

            String bestBatterText = bestBat != null
                    ? bestBat.name() + " — " + bestBat.runs() + " (" + bestBat.balls() + ")"
                    : "No batter stats recorded";
            String bestBowlerText = bestBowl != null
                    ? bestBowl.name() + " — " + bestBowl.wickets() + "/" + bestBowl.runsConceded() + " (" + bestBowl.overs() + " ov)"
                    : "No bowler stats recorded";

            String summaryText = String.format(
                    "%s posted %d/%d in %s overs (RR %.2f) against %s. %s led with the bat while %s topped the bowling figures.",
                    inn.battingTeam(), inn.score(), inn.wickets(), inn.overs(), inn.runRate(),
                    inn.bowlingTeam(), bestBatterText, bestBowlerText
            );

            if (aiClientRouter.isExternalAiEnabled()) {
                try {
                    String sys = "Summarize this cricket innings in 2 concise factual sentences using ONLY the supplied stats. Never invent players or numbers.";
                    String aiReply = aiClientRouter.complete(sys, summaryText);
                    if (aiReply != null && !aiReply.isBlank()) {
                        summaryText = aiReply.trim();
                    }
                } catch (Exception ex) {
                    log.debug("AI innings summary fell back to verified stats text: {}", ex.getMessage());
                }
            }

            List<String> highlights = List.of(
                    inn.battingTeam() + " finished on " + inn.score() + "/" + inn.wickets() + " (" + inn.overs() + " overs).",
                    "Top batter: " + bestBatterText + ".",
                    "Best bowler: " + bestBowlerText + "."
            );

            String id = UUID.randomUUID().toString();
            AiSummaryDto dto = new AiSummaryDto(
                    id, matchId, innings, "INNINGS_SUMMARY", aiClientRouter.activeProvider(),
                    inn.battingTeam() + " Innings " + innings + " Wrap",
                    highlights, bestBatterText, bestBowlerText,
                    inn.currentPartnership() != null
                            ? inn.currentPartnership().batterOne() + " & " + inn.currentPartnership().batterTwo()
                                + " (" + inn.currentPartnership().runs() + " off " + inn.currentPartnership().balls() + ")"
                            : "N/A",
                    inn.fallOfWickets().isEmpty()
                            ? "Steady unbroken batting effort."
                            : "Key wicket: " + inn.fallOfWickets().get(inn.fallOfWickets().size() - 1).batsman()
                                + " at " + inn.fallOfWickets().get(inn.fallOfWickets().size() - 1).scoreAtFall() + "/" + inn.wickets(),
                    summaryText, null, java.time.Instant.now()
            );

            summaryRepository.save(AiSummary.builder()
                    .id(id).matchId(matchId).innings(innings).summaryType("INNINGS_SUMMARY")
                    .contentJson(objectMapper.writeValueAsString(dto))
                    .provider(aiClientRouter.activeProvider())
                    .build());

            broadcaster.broadcastSummaryReady(matchId, innings, "INNINGS_SUMMARY");
        } catch (Exception ex) {
            log.warn("Failed generating innings summary for match={} inn={}: {}", matchId, innings, ex.getMessage());
        }
    }

    @Override
    @Async("aiCommentaryExecutor")
    @Transactional
    public void generateMatchRecapAsync(String matchId, String resultText) {
        if (summaryRepository.findByMatchIdAndInningsAndSummaryType(matchId, 2, "MATCH_RECAP").isPresent()) {
            return;
        }
        try {
            ScorecardDto sc = analyticsService.getScorecard(matchId);
            BatterLineDto topBat = sc.innings().stream()
                    .flatMap(i -> i.batting().stream())
                    .max(Comparator.comparingInt(BatterLineDto::runs)).orElse(null);
            BowlerLineDto topBowl = sc.innings().stream()
                    .flatMap(i -> i.bowling().stream())
                    .max(Comparator.comparingInt(BowlerLineDto::wickets)
                            .thenComparingDouble(b -> -b.economy())).orElse(null);

            String topBatStr = topBat != null ? topBat.name() + " (" + topBat.runs() + " off " + topBat.balls() + ")" : "N/A";
            String topBowlStr = topBowl != null ? topBowl.name() + " (" + topBowl.wickets() + "/" + topBowl.runsConceded() + ")" : "N/A";
            String resolvedResult = resultText != null && !resultText.isBlank() ? resultText : "Match completed.";

            String id = UUID.randomUUID().toString();
            AiSummaryDto dto = new AiSummaryDto(
                    id, matchId, 2, "MATCH_RECAP", aiClientRouter.activeProvider(),
                    "Match Recap — Final Verdict",
                    List.of(resolvedResult, "Standout batter: " + topBatStr, "Standout bowler: " + topBowlStr),
                    topBatStr, topBowlStr, "See innings scorecards for full partnership splits.",
                    "Decisive final-phase breakthroughs sealed the result.",
                    resolvedResult + " Top performer with the bat: " + topBatStr + "; with the ball: " + topBowlStr + ".",
                    resolvedResult, java.time.Instant.now()
            );

            summaryRepository.save(AiSummary.builder()
                    .id(id).matchId(matchId).innings(2).summaryType("MATCH_RECAP")
                    .contentJson(objectMapper.writeValueAsString(dto))
                    .provider(aiClientRouter.activeProvider())
                    .build());

            broadcaster.broadcastSummaryReady(matchId, 2, "MATCH_RECAP");
        } catch (Exception ex) {
            log.warn("Failed generating match recap for match={}: {}", matchId, ex.getMessage());
        }
    }
}
