package com.krikbuzz.live.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "prediction_point_transactions",
    uniqueConstraints = @UniqueConstraint(name = "uk_ppt_prediction", columnNames = "prediction_id"),
    indexes = {
        @Index(name = "idx_ppt_user", columnList = "user_id"),
        @Index(name = "idx_ppt_match", columnList = "match_id")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PredictionPointTransaction {

    @Id
    @Column(length = 64, nullable = false)
    private String id;

    @Column(name = "prediction_id", length = 64, nullable = false, unique = true)
    private String predictionId;

    @Column(name = "user_id", length = 64, nullable = false)
    private String userId;

    @Column(name = "match_id", length = 64, nullable = false)
    private String matchId;

    @Column(nullable = false)
    private int innings;

    @Column(name = "over_number", nullable = false)
    private int over;

    @Column(name = "points_awarded", nullable = false)
    private int pointsAwarded;

    @Column(length = 20, nullable = false)
    private String outcome;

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
