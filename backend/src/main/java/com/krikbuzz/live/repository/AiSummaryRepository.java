package com.krikbuzz.live.repository;

import com.krikbuzz.live.entity.AiSummary;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AiSummaryRepository extends JpaRepository<AiSummary, String> {
    List<AiSummary> findByMatchIdOrderByInningsAscCreatedAtDesc(String matchId);
    Optional<AiSummary> findByMatchIdAndInningsAndSummaryType(String matchId, int innings, String summaryType);
}
