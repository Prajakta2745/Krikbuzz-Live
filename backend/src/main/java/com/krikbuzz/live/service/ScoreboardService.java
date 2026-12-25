package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.entity.Match;

public interface ScoreboardService {
    ScoreboardDto getScoreboard(String matchId);
    ScoreboardDto buildScoreboard(Match match, long latestSeq, String lastCommentary, boolean currentOverHasAnyBall);
}
