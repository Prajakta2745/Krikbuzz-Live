package com.krikbuzz.live.repository;

import com.krikbuzz.live.entity.ScoringAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ScoringAuditLogRepository extends JpaRepository<ScoringAuditLog, String> {
    List<ScoringAuditLog> findTop100ByMatchIdOrderByCreatedAtDesc(String matchId);
}
