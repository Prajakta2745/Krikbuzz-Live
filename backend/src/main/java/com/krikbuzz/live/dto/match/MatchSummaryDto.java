package com.krikbuzz.live.dto.match;

import java.time.Instant;

public record MatchSummaryDto(
        String id,
        String title,
        String teamA,
        String teamB,
        String status,
        int currentInnings,
        int currentScore,
        int wickets,
        int legalBalls,
        String overs,
        double runRate,
        Integer target,
        int maxOvers,
        String seriesName,
        String venue,
        Instant matchDate,
        String resultText,
        Instant createdAt
) {
}
