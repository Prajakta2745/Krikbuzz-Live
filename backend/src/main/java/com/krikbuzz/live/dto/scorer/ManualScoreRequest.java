package com.krikbuzz.live.dto.scorer;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record ManualScoreRequest(
        @Min(0) @Max(6) int runs,
        @Min(0) @Max(5) int extras,
        String extraType, // null | WIDE | NO_BALL | BYE | LEG_BYE
        @JsonProperty("isWicket") boolean isWicket,
        String dismissalType,
        String batsman,
        String nonStriker,
        String bowler,
        Double pitchX,
        Double pitchY,
        Double wagonAngle,
        Double wagonDistance
) {
}
