package com.krikbuzz.live.repository;

import com.krikbuzz.live.entity.Prediction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PredictionRepository extends JpaRepository<Prediction, String> {

    List<Prediction> findByMatchIdAndInningsAndOver(String matchId, int innings, int over);

    List<Prediction> findByMatchIdAndUserIdOrderByInningsDescOverDesc(String matchId, String userId);

    Optional<Prediction> findByUserIdAndMatchIdAndInningsAndOver(String userId, String matchId, int innings, int over);

    boolean existsByUserIdAndMatchIdAndInningsAndOver(String userId, String matchId, int innings, int over);

    @Query("SELECT p FROM Prediction p JOIN FETCH p.user WHERE p.matchId = :matchId")
    List<Prediction> findAllByMatchIdWithUser(@Param("matchId") String matchId);
}
