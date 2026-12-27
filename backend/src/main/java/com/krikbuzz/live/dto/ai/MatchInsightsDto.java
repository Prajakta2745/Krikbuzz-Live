package com.krikbuzz.live.dto.ai;

import java.util.List;
import java.util.Map;

public record MatchInsightsDto(
        String matchId,
        String provider,
        Map<String, Object> calculatedStats,
        List<InsightItemDto> aiInterpretations
) {
    public record InsightItemDto(
            String category,
            String title,
            String detail
    ) {
    }
}
