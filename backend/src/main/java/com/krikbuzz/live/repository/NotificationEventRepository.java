package com.krikbuzz.live.repository;

import com.krikbuzz.live.entity.NotificationEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationEventRepository extends JpaRepository<NotificationEvent, String> {
    boolean existsByEventKey(String eventKey);
    List<NotificationEvent> findTop30ByMatchIdOrderByCreatedAtDesc(String matchId);
}
