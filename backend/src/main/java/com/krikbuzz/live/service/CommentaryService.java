package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.entity.Ball;

public interface CommentaryService {
    String buildInstantCommentary(Ball ball);
    void generateAndPublishAiCommentaryAsync(String ballId, String matchId, Ball ball, ScoreboardDto scoreboard);
}
