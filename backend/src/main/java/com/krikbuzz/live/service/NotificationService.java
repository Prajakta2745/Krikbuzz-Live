package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.notification.NotificationDtos.*;

import java.util.List;

public interface NotificationService {
    void subscribe(SubscribeRequest request, String userId);
    void unsubscribe(String endpoint);
    List<NotificationEventDto> getRecentEvents(String matchId);
    void emitOnce(String matchId, String eventKey, String eventType, String title, String body);
}
