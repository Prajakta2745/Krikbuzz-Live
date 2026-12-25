package com.krikbuzz.live.dto.common;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record SimulatorTriggerRequest(
        @Min(value = 1, message = "Count must be at least 1")
        @Max(value = 30, message = "Cannot simulate more than 30 balls per call")
        Integer count
) {
    public int resolvedCount() {
        return count == null ? 1 : count;
    }
}
