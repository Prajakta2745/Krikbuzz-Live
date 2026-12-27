package com.krikbuzz.live.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "notification_events",
    uniqueConstraints = @UniqueConstraint(name = "uk_notif_event_key", columnNames = "event_key"),
    indexes = @Index(name = "idx_notif_match_created", columnList = "match_id, created_at")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationEvent {

    @Id
    @Column(length = 64, nullable = false)
    private String id;

    @Column(name = "match_id", length = 64, nullable = false)
    private String matchId;

    @Column(name = "event_key", length = 160, nullable = false)
    private String eventKey;

    @Column(name = "event_type", length = 40, nullable = false)
    private String eventType;

    @Column(length = 160, nullable = false)
    private String title;

    @Column(length = 400, nullable = false)
    private String body;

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
