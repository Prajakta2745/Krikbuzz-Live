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
        String bowler,
        int runs,
        int extras,
        String extraType,
        @JsonProperty("isLegal") boolean isLegal,
        @JsonProperty("isWicket") boolean isWicket,
        String dismissalType,
        String commentary,
        Instant createdAt
) {
}
