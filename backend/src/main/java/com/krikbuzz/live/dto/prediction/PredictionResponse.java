package com.krikbuzz.live.dto.prediction;

import java.time.Instant;

public record PredictionResponse(
        String id,
        String userId,
        String matchId,
        String matchTitle,
        int innings,
        int over,
        String bucket,
        Integer actualRuns,
        Integer points,
        String status,
        String resultMessage,
        Instant createdAt
) {
}
