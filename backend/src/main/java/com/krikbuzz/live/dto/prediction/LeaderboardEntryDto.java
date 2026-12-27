package com.krikbuzz.live.dto.prediction;

public record LeaderboardEntryDto(
        int rank,
        String userId,
        String userName,
        int totalPoints,
        int totalPredictions,
        int exactHits,
        int adjacentHits,
        int missedPredictions,
        double accuracy
) {
}
