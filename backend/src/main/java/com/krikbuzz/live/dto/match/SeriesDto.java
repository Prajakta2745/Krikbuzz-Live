package com.krikbuzz.live.dto.match;

import java.util.List;

public record SeriesDto(
        String name,
        int totalMatches,
        int liveCount,
        int upcomingCount,
        int completedCount,
        List<MatchSummaryDto> matches
) {
}
