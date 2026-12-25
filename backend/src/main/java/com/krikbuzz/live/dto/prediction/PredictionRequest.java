package com.krikbuzz.live.dto.prediction;

import com.krikbuzz.live.validation.ValidBucket;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record PredictionRequest(
        @Min(value = 1, message = "Innings must be 1 or 2")
        @Max(value = 2, message = "Innings must be 1 or 2")
        int innings,

        @Min(value = 1, message = "Over must be at least 1")
        @Max(value = 50, message = "Over exceeds maximum limit")
        int over,

        @NotBlank(message = "Bucket is required")
        @ValidBucket
        String bucket
) {
}
