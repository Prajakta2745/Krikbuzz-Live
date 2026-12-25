package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.common.SimulatorTriggerResponse;
import com.krikbuzz.live.dto.match.BallDto;

public interface SimulatorService {
    BallDto simulateNextBall(String matchId);
    SimulatorTriggerResponse simulateMultipleBalls(String matchId, int count);
    boolean tryAcquireLease(String matchId);
}
