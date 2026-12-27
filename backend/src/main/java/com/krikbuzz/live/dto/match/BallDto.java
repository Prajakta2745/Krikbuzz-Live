package com.krikbuzz.live.dto.match;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;

public record BallDto(
        String id,
        String matchId,
        long seq,
        int innings,
        int over,
        int ball,
        String batsman,
        String nonStriker,
        String bowler,
        int runs,
        int extras,
        String extraType,
        @JsonProperty("isLegal") boolean isLegal,
        @JsonProperty("isWicket") boolean isWicket,
        String dismissalType,
        Double pitchX,
        Double pitchY,
        Double wagonAngle,
        Double wagonDistance,
        String commentarySource,
        String commentary,
        Instant createdAt
) {
}
