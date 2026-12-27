package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.match.MatchAnalyticsDto;
import com.krikbuzz.live.dto.match.ScorecardDto;
import com.krikbuzz.live.dto.match.SeriesDto;

import java.util.List;

public interface MatchAnalyticsService {
    ScorecardDto getScorecard(String matchId);
    MatchAnalyticsDto getAnalytics(String matchId);
    List<SeriesDto> listSeries();
}
