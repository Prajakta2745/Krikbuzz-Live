package com.krikbuzz.live.dto.chat;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChatRequest(
        @NotBlank(message = "Message text cannot be empty")
        @Size(max = 500, message = "Message cannot exceed 500 characters")
        String text
) {
}
