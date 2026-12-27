package com.krikbuzz.live.controller;

import com.krikbuzz.live.dto.ai.AiSummaryDto;
import com.krikbuzz.live.dto.ai.MatchInsightsDto;
import com.krikbuzz.live.dto.match.*;
import com.krikbuzz.live.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/matches")
@RequiredArgsConstructor
public class MatchController {

    private final MatchService matchService;
    private final ScoreboardService scoreboardService;
    private final BallService ballService;
    private final MatchAnalyticsService analyticsService;
    private final AiInsightsService aiInsightsService;

    @GetMapping
    public ResponseEntity<MatchesResponse> listMatches() {
        return ResponseEntity.ok(matchService.listMatches());
    }

    @GetMapping("/{id}")
    public ResponseEntity<MatchSummaryDto> getMatch(@PathVariable String id) {
        return ResponseEntity.ok(matchService.getMatchSummary(id));
    }

    @GetMapping("/{id}/scoreboard")
    public ResponseEntity<ScoreboardDto> getScoreboard(@PathVariable String id) {
        return ResponseEntity.ok(scoreboardService.getScoreboard(id));
    }

    @GetMapping("/{id}/scorecard")
    public ResponseEntity<ScorecardDto> getScorecard(@PathVariable String id) {
        return ResponseEntity.ok(analyticsService.getScorecard(id));
    }

    @GetMapping("/{id}/analytics")
    public ResponseEntity<MatchAnalyticsDto> getAnalytics(@PathVariable String id) {
        return ResponseEntity.ok(analyticsService.getAnalytics(id));
    }

    @GetMapping("/{id}/insights")
    public ResponseEntity<MatchInsightsDto> getInsights(@PathVariable String id) {
        return ResponseEntity.ok(aiInsightsService.getMatchInsights(id));
    }

    @GetMapping("/{id}/summaries")
    public ResponseEntity<List<AiSummaryDto>> getSummaries(@PathVariable String id) {
        return ResponseEntity.ok(aiInsightsService.getSummaries(id));
    }

    @GetMapping("/{id}/balls")
    public ResponseEntity<BallsResponse> getBallsSince(
            @PathVariable String id,
            @RequestParam(name = "since", defaultValue = "0") long since
    ) {
        return ResponseEntity.ok(ballService.getBallsSince(id, since));
    }
}
