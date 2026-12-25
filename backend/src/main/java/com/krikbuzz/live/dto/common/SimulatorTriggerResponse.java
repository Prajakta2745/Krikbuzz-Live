package com.krikbuzz.live.dto.common;

import com.krikbuzz.live.dto.match.BallDto;
import com.krikbuzz.live.dto.match.ScoreboardDto;

import java.util.List;

public record SimulatorTriggerResponse(
        String matchId,
        int generatedCount,
        List<BallDto> balls,
        ScoreboardDto scoreboard
) {
}
