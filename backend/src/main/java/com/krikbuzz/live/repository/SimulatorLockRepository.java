package com.krikbuzz.live.repository;

import com.krikbuzz.live.entity.SimulatorLock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

public interface SimulatorLockRepository extends JpaRepository<SimulatorLock, String> {

    @Modifying
    @Query("""
        UPDATE SimulatorLock l
        SET l.ownerId = :ownerId,
            l.lockedUntil = :lockedUntil,
            l.updatedAt = :now
        WHERE l.matchId = :matchId
          AND (l.lockedUntil < :now OR l.ownerId = :ownerId)
        """)
    int tryAcquireOrRenewLease(
            @Param("matchId") String matchId,
            @Param("ownerId") String ownerId,
            @Param("now") Instant now,
            @Param("lockedUntil") Instant lockedUntil
    );
}
