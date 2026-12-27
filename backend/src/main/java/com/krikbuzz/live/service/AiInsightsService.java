package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.ai.AiSummaryDto;
import com.krikbuzz.live.dto.ai.MatchInsightsDto;

import java.util.List;

public interface AiInsightsService {
    MatchInsightsDto getMatchInsights(String matchId);
    List<AiSummaryDto> getSummaries(String matchId);
    void generateInningsSummaryAsync(String matchId, int innings);
    void generateMatchRecapAsync(String matchId, String resultText);
}
