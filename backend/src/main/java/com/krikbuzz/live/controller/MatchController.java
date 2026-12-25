package com.krikbuzz.live.controller;

import com.krikbuzz.live.dto.match.BallsResponse;
import com.krikbuzz.live.dto.match.MatchSummaryDto;
import com.krikbuzz.live.dto.match.MatchesResponse;
import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.service.BallService;
import com.krikbuzz.live.service.MatchService;
import com.krikbuzz.live.service.ScoreboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/matches")
@RequiredArgsConstructor
public class MatchController {

    private final MatchService matchService;
    private final ScoreboardService scoreboardService;
    private final BallService ballService;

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

    @GetMapping("/{id}/balls")
    public ResponseEntity<BallsResponse> getBallsSince(
            @PathVariable String id,
            @RequestParam(name = "since", defaultValue = "0") long since
    ) {
        return ResponseEntity.ok(ballService.getBallsSince(id, since));
    }
}
