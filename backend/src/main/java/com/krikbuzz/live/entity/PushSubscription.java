package com.krikbuzz.live.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "push_subscriptions",
    uniqueConstraints = @UniqueConstraint(name = "uk_push_endpoint_hash", columnNames = "endpoint_hash"),
    indexes = @Index(name = "idx_push_match", columnList = "match_id, events_enabled")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PushSubscription {

    @Id
    @Column(length = 64, nullable = false)
    private String id;

    @Column(name = "user_id", length = 64)
    private String userId;

    @Column(name = "match_id", length = 64, nullable = false)
    private String matchId;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String endpoint;

    @Column(name = "endpoint_hash", length = 64, nullable = false)
    private String endpointHash;

    @Column(length = 255)
    private String p256dh;

    @Column(name = "auth_key", length = 255)
    private String authKey;

    @Column(name = "events_enabled", nullable = false)
    private boolean eventsEnabled;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }
}
