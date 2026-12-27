package com.krikbuzz.live.repository;

import com.krikbuzz.live.entity.PredictionPointTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PredictionPointTransactionRepository extends JpaRepository<PredictionPointTransaction, String> {
    boolean existsByPredictionId(String predictionId);
}
