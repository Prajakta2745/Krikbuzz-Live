package com.krikbuzz.live.repository;

import com.krikbuzz.live.entity.Ball;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BallRepository extends JpaRepository<Ball, String> {

    List<Ball> findByMatchIdAndSeqGreaterThanOrderBySeqAsc(String matchId, long seq);

    List<Ball> findByMatchIdAndUndoneFalseAndSeqGreaterThanOrderBySeqAsc(String matchId, long seq);

    List<Ball> findByMatchIdOrderBySeqAsc(String matchId);

    List<Ball> findByMatchIdAndUndoneFalseOrderBySeqAsc(String matchId);

    List<Ball> findTop12ByMatchIdOrderBySeqDesc(String matchId);

    List<Ball> findTop60ByMatchIdAndUndoneFalseOrderBySeqDesc(String matchId);

    List<Ball> findTop180ByMatchIdAndUndoneFalseOrderBySeqDesc(String matchId);

    List<Ball> findTop120ByMatchIdAndUndoneFalseAndSeqGreaterThanOrderBySeqDesc(String matchId, long seq);

    Optional<Ball> findTopByMatchIdOrderBySeqDesc(String matchId);

    Optional<Ball> findTopByMatchIdAndUndoneFalseOrderBySeqDesc(String matchId);

    List<Ball> findByMatchIdAndInningsAndOverOrderBySeqAsc(String matchId, int innings, int over);

    List<Ball> findByMatchIdAndInningsOrderBySeqAsc(String matchId, int innings);

    List<Ball> findByMatchIdAndInningsAndUndoneFalseOrderBySeqAsc(String matchId, int innings);

    boolean existsByMatchIdAndInningsAndOver(String matchId, int innings, int over);

    boolean existsByMatchIdAndInningsAndOverAndUndoneFalse(String matchId, int innings, int over);

    @Query("SELECT COALESCE(MAX(b.seq), 0) FROM Ball b WHERE b.matchId = :matchId")
    long findMaxSeqByMatchId(@Param("matchId") String matchId);

    @Query("SELECT COALESCE(SUM(b.runs + b.extras), 0) FROM Ball b WHERE b.matchId = :matchId AND b.innings = :innings AND b.over = :over AND b.undone = false")
    int sumTotalRunsInOver(@Param("matchId") String matchId, @Param("innings") int innings, @Param("over") int over);
}
