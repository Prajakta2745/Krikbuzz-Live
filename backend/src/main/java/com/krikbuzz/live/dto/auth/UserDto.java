package com.krikbuzz.live.dto.auth;

public record UserDto(
        String id,
        String name,
        String email,
        String role
) {
}
