package com.krikbuzz.live.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "simulator_locks")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SimulatorLock {

    @Id
    @Column(name = "match_id", length = 64, nullable = false)
    private String matchId;

    @Column(name = "owner_id", length = 120, nullable = false)
    private String ownerId;

    @Column(name = "locked_until", nullable = false)
    private Instant lockedUntil;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
