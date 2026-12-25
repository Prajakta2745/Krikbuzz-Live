package com.krikbuzz.live.dto.prediction;

import java.util.List;

public record LeaderboardResponse(
        String matchId,
        List<LeaderboardEntryDto> leaderboard
) {
}
