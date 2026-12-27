package com.krikbuzz.live.controller;

import com.krikbuzz.live.dto.prediction.LeaderboardResponse;
import com.krikbuzz.live.service.LeaderboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class LeaderboardController {

    private final LeaderboardService leaderboardService;

    @GetMapping("/api/matches/{id}/leaderboard")
    public ResponseEntity<LeaderboardResponse> getLeaderboard(@PathVariable String id) {
        return ResponseEntity.ok(leaderboardService.getLeaderboard(id));
    }

    @GetMapping("/api/leaderboard")
    public ResponseEntity<LeaderboardResponse> getOverallLeaderboard() {
        return ResponseEntity.ok(leaderboardService.getOverallLeaderboard());
    }
}
