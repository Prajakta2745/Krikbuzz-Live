package com.krikbuzz.live.dto.chat;

import java.time.Instant;

public record ChatMessageDto(
        String id,
        String matchId,
        String userId,
        String userName,
        String userRole,
        String text,
        Instant createdAt
) {
}
