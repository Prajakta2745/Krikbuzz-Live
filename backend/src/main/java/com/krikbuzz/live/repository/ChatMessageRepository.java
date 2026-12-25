package com.krikbuzz.live.repository;

import com.krikbuzz.live.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, String> {

    @Query("SELECT c FROM ChatMessage c JOIN FETCH c.user WHERE c.matchId = :matchId ORDER BY c.createdAt DESC LIMIT 100")
    List<ChatMessage> findRecentByMatchIdWithUser(@Param("matchId") String matchId);
}
