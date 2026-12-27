package com.krikbuzz.live.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "balls",
    uniqueConstraints = @UniqueConstraint(name = "uk_balls_match_seq", columnNames = {"match_id", "seq"}),
    indexes = {
        @Index(name = "idx_balls_match_seq", columnList = "match_id, seq"),
        @Index(name = "idx_balls_match_innings_over", columnList = "match_id, innings, over_number")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ball {

    @Id
    @Column(length = 64, nullable = false)
    private String id;

    @Column(name = "match_id", length = 64, nullable = false)
    private String matchId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "match_id", insertable = false, updatable = false)
    private Match match;

    @Column(nullable = false)
    private long seq;

    @Column(nullable = false)
    private int innings;

    @Column(name = "over_number", nullable = false)
    private int over;

    @Column(name = "ball_number", nullable = false)
    private int ball;

    @Column(length = 120, nullable = false)
    private String batsman;

    @Column(name = "non_striker", length = 120)
    private String nonStriker;

    @Column(length = 120, nullable = false)
    private String bowler;

    @Column(nullable = false)
    private int runs;

    @Column(nullable = false)
    private int extras;

    @Enumerated(EnumType.STRING)
    @Column(name = "extra_type", length = 20)
    private ExtraType extraType;

    @Column(name = "is_legal", nullable = false)
    private boolean legal;

    @Column(name = "is_wicket", nullable = false)
    private boolean wicket;

    @Column(name = "dismissal_type", length = 60)
    private String dismissalType;

    @Column(name = "pitch_x")
    private Double pitchX;

    @Column(name = "pitch_y")
    private Double pitchY;

    @Column(name = "wagon_angle")
    private Double wagonAngle;

    @Column(name = "wagon_distance")
    private Double wagonDistance;

    @Column(name = "is_undone", nullable = false)
    private boolean undone;

    @Column(name = "commentary_source", length = 20, nullable = false)
    private String commentarySource;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String commentary;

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
        if (this.commentary == null) {
            this.commentary = "";
        }
        if (this.commentarySource == null || this.commentarySource.isBlank()) {
            this.commentarySource = "INSTANT";
        }
    }
}
