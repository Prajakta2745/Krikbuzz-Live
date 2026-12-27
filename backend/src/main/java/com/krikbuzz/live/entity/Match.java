package com.krikbuzz.live.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "matches")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Match {

    @Id
    @Column(length = 64, nullable = false)
    private String id;

    @Column(length = 200, nullable = false)
    private String title;

    @Column(name = "team_a", length = 40, nullable = false)
    private String teamA;

    @Column(name = "team_b", length = 40, nullable = false)
    private String teamB;

    @Enumerated(EnumType.STRING)
    @Column(length = 30, nullable = false)
    private MatchStatus status;

    @Column(name = "current_innings", nullable = false)
    private int currentInnings;

    @Column(name = "current_score", nullable = false)
    private int currentScore;

    @Column(name = "wickets", nullable = false)
    private int wickets;

    @Column(name = "legal_balls", nullable = false)
    private int legalBalls;

    @Column(name = "target")
    private Integer target;

    @Column(name = "first_innings_score")
    private Integer firstInningsScore;

    @Column(name = "max_overs", nullable = false)
    private int maxOvers;

    @Column(name = "series_name", length = 150)
    private String seriesName;

    @Column(name = "venue", length = 150)
    private String venue;

    @Column(name = "match_date")
    private Instant matchDate;

    @Column(name = "current_striker", length = 120)
    private String currentStriker;

    @Column(name = "current_non_striker", length = 120)
    private String currentNonStriker;

    @Column(name = "current_bowler", length = 120)
    private String currentBowler;

    @Column(name = "result_text", length = 200)
    private String resultText;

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
        if (this.status == null) {
            this.status = MatchStatus.LIVE;
        }
        if (this.currentInnings <= 0) {
            this.currentInnings = 1;
        }
        if (this.maxOvers <= 0) {
            this.maxOvers = 20;
        }
    }
}
