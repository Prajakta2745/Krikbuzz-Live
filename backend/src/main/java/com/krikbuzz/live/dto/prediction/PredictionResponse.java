package com.krikbuzz.live.dto.prediction;

import java.time.Instant;

public record PredictionResponse(
        String id,
        String userId,
        String matchId,
        int innings,
        int over,
        String bucket,
        Integer points,
        String status,
        Instant createdAt
) {
}
