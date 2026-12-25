package com.krikbuzz.live.dto.ai;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AskMatchRequest(
        @NotBlank(message = "Question is required")
        @Size(max = 400, message = "Question cannot exceed 400 characters")
        String question
) {
}
