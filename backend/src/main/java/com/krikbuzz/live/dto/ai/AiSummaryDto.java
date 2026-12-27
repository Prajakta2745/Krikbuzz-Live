package com.krikbuzz.live.dto.ai;

import java.time.Instant;
import java.util.List;

public record AiSummaryDto(
        String id,
        String matchId,
        int innings,
        String summaryType,
        String provider,
        String headline,
        List<String> highlights,
        String bestBatter,
        String bestBowler,
        String keyPartnership,
        String turningPoint,
        String summary,
        String finalResult,
        Instant createdAt
) {
}
