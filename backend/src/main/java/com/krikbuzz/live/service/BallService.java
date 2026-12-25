package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.match.BallDto;
import com.krikbuzz.live.dto.match.BallsResponse;
import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.entity.Ball;

public interface BallService {
    BallsResponse getBallsSince(String matchId, long sinceSeq);
    BallDto toDto(Ball ball);
    ScoreboardDto recordDelivery(String matchId, Ball incomingBall);
    void updateCommentary(String ballId, String matchId, long seq, String commentary);
}
