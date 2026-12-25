package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.match.MatchSummaryDto;
import com.krikbuzz.live.dto.match.MatchesResponse;
import com.krikbuzz.live.entity.Match;

public interface MatchService {
    MatchesResponse listMatches();
    Match getMatchOrThrow(String matchId);
    MatchSummaryDto getMatchSummary(String matchId);
    void ensureDemoMatchExists();
}
