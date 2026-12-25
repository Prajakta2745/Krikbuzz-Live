package com.krikbuzz.live.dto.match;

import java.util.List;

public record MatchesResponse(List<MatchSummaryDto> matches) {
}
