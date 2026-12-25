package com.krikbuzz.live.dto.auth;

public record AuthResponse(
        String token,
        UserDto user
) {
}
