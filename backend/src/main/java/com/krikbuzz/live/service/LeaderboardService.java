package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.prediction.LeaderboardResponse;

public interface LeaderboardService {
    LeaderboardResponse getLeaderboard(String matchId);
    LeaderboardResponse getOverallLeaderboard();
}
