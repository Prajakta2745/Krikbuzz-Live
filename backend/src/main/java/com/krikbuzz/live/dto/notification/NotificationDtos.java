package com.krikbuzz.live.dto.notification;

import jakarta.validation.constraints.NotBlank;
import java.time.Instant;

public record NotificationDtos() {
    public record SubscribeRequest(
            @NotBlank String matchId,
            @NotBlank String endpoint,
            String p256dh,
            String authKey
    ) {}

    public record UnsubscribeRequest(@NotBlank String endpoint) {}

    public record NotificationEventDto(
            String id,
            String matchId,
            String eventType,
            String title,
            String body,
            Instant createdAt
    ) {}
}
