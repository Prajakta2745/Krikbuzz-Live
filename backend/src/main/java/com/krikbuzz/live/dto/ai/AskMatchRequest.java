package com.krikbuzz.live.dto.ai;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record AskMatchRequest(
        @NotBlank(message = "Question is required")
        @Size(max = 400, message = "Question cannot exceed 400 characters")
        String question,
        List<TurnDto> history
) {
    public record TurnDto(String role, String text) {
    }
}
