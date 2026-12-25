package com.krikbuzz.live.dto.common;

import java.time.Instant;
import java.util.Map;

public record ErrorResponse(
        String error,
        String message,
        int status,
        Instant timestamp,
        Map<String, String> details
) {
    public static ErrorResponse of(String error, String message, int status) {
        return new ErrorResponse(error, message, status, Instant.now(), null);
    }

    public static ErrorResponse of(String error, String message, int status, Map<String, String> details) {
        return new ErrorResponse(error, message, status, Instant.now(), details);
    }
}
