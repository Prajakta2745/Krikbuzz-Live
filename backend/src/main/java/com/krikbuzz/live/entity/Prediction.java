package com.krikbuzz.live.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "predictions",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_predictions_user_match_innings_over",
        columnNames = {"user_id", "match_id", "innings", "over_number"}
    ),
    indexes = {
        @Index(name = "idx_predictions_match_user", columnList = "match_id, user_id"),
        @Index(name = "idx_predictions_match_innings_over", columnList = "match_id, innings, over_number")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Prediction {

    @Id
    @Column(length = 64, nullable = false)
    private String id;

    @Column(name = "user_id", length = 64, nullable = false)
    private String userId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", insertable = false, updatable = false)
    private User user;

    @Column(name = "match_id", length = 64, nullable = false)
    private String matchId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "match_id", insertable = false, updatable = false)
    private Match match;

    @Column(nullable = false)
    private int innings;

    @Column(name = "over_number", nullable = false)
    private int over;

    @Column(length = 10, nullable = false)
    private String bucket;

    @Column(name = "points")
    private Integer points;

    @Column(name = "actual_runs")
    private Integer actualRuns;

    @Column(name = "result_status", length = 20)
    private String resultStatus;

    @Column(name = "result_message", length = 200)
    private String resultMessage;

    @Column(name = "scored_at")
    private Instant scoredAt;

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
        if (this.resultStatus == null || this.resultStatus.isBlank()) {
            this.resultStatus = "PENDING";
        }
    }
}
