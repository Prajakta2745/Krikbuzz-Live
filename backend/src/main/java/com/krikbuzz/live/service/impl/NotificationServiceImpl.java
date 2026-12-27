package com.krikbuzz.live.service.impl;

import com.krikbuzz.live.dto.notification.NotificationDtos.*;
import com.krikbuzz.live.entity.NotificationEvent;
import com.krikbuzz.live.entity.PushSubscription;
import com.krikbuzz.live.repository.NotificationEventRepository;
import com.krikbuzz.live.repository.PushSubscriptionRepository;
import com.krikbuzz.live.service.NotificationService;
import com.krikbuzz.live.websocket.MatchEventBroadcaster;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final PushSubscriptionRepository subscriptionRepository;
    private final NotificationEventRepository eventRepository;
    private final MatchEventBroadcaster broadcaster;

    @Override
    @Transactional
    public void subscribe(SubscribeRequest request, String userId) {
        String hash = sha256(request.endpoint().trim());
        PushSubscription sub = subscriptionRepository.findByEndpointHash(hash)
                .orElseGet(() -> PushSubscription.builder()
                        .endpoint(request.endpoint().trim())
                        .endpointHash(hash)
                        .build());
        sub.setUserId(userId);
        sub.setMatchId(request.matchId().trim());
        sub.setP256dh(request.p256dh());
        sub.setAuthKey(request.authKey());
        sub.setEventsEnabled(true);
        subscriptionRepository.save(sub);
    }

    @Override
    @Transactional
    public void unsubscribe(String endpoint) {
        String hash = sha256(endpoint.trim());
        subscriptionRepository.findByEndpointHash(hash).ifPresent(sub -> {
            sub.setEventsEnabled(false);
            subscriptionRepository.save(sub);
        });
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationEventDto> getRecentEvents(String matchId) {
        return eventRepository.findTop30ByMatchIdOrderByCreatedAtDesc(matchId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void emitOnce(String matchId, String eventKey, String eventType, String title, String body) {
        if (eventRepository.existsByEventKey(eventKey)) {
            return;
        }
        try {
            NotificationEvent saved = eventRepository.saveAndFlush(NotificationEvent.builder()
                    .matchId(matchId)
                    .eventKey(eventKey)
                    .eventType(eventType)
                    .title(title)
                    .body(body)
                    .build());
            broadcaster.broadcastNotification(matchId, toDto(saved));
            int subscribers = subscriptionRepository.findByMatchIdAndEventsEnabledTrue(matchId).size();
            log.info("Notification emitted [{}] match={} subs={} title={}", eventType, matchId, subscribers, title);
        } catch (DataIntegrityViolationException ex) {
            log.debug("Duplicate notification suppressed for key={}", eventKey);
        }
    }

    private NotificationEventDto toDto(NotificationEvent e) {
        return new NotificationEventDto(e.getId(), e.getMatchId(), e.getEventType(), e.getTitle(), e.getBody(), e.getCreatedAt());
    }

    private String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(input.getBytes(StandardCharsets.UTF_8)));        } catch (Exception ex) {
            return Integer.toHexString(input.hashCode());
        }
    }
}
