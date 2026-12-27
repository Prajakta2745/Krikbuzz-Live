package com.krikbuzz.live.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "scoring_audit_logs",
    indexes = @Index(name = "idx_audit_match_created", columnList = "match_id, created_at")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScoringAuditLog {

    @Id
    @Column(length = 64, nullable = false)
    private String id;

    @Column(name = "match_id", length = 64, nullable = false)
    private String matchId;

    @Column(name = "ball_id", length = 64)
    private String ballId;

    @Column(name = "ball_seq")
    private Long ballSeq;

    @Column(name = "actor_user_id", length = 64, nullable = false)
    private String actorUserId;

    @Column(name = "actor_name", length = 120, nullable = false)
    private String actorName;

    @Column(length = 40, nullable = false)
    private String action;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String details;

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
