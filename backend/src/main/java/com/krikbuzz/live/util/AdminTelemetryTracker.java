package com.krikbuzz.live.util;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Thread-safe bounded ring buffer capturing chat moderation blocks and rate-limit events
 * for the protected Admin Dashboard.
 */
@Component
public class AdminTelemetryTracker {

    public record ModerationEvent(
            String type, // MODERATION_REJECTED | RATE_LIMIT
            String matchId,
            String userId,
            String reason,
            String snippet,
            Instant timestamp
    ) {}

    private static final int MAX_EVENTS = 100;
    private final Deque<ModerationEvent> events = new ArrayDeque<>();
    private final AtomicLong moderationBlockedCount = new AtomicLong(0);
    private final AtomicLong rateLimitCount = new AtomicLong(0);

    public synchronized void recordModerationBlock(String matchId, String userId, String reason, String text) {
        moderationBlockedCount.incrementAndGet();
        push(new ModerationEvent("MODERATION_REJECTED", matchId, userId, reason, truncate(text), Instant.now()));
    }

    public synchronized void recordRateLimit(String matchId, String userId, String text) {
        rateLimitCount.incrementAndGet();
        push(new ModerationEvent("RATE_LIMIT", matchId, userId, "Exceeded 5 messages / 10 seconds", truncate(text), Instant.now()));
    }

    public synchronized List<ModerationEvent> getRecentEvents() {
        return new ArrayList<>(events);
    }

    public long getModerationBlockedCount() {
        return moderationBlockedCount.get();
    }

    public long getRateLimitCount() {
        return rateLimitCount.get();
    }

    private void push(ModerationEvent event) {
        events.addFirst(event);
        while (events.size() > MAX_EVENTS) {
            events.removeLast();
        }
    }

    private String truncate(String text) {
        if (text == null) return "";
        String t = text.trim();
        return t.length() > 100 ? t.substring(0, 100) + "..." : t;
    }
}
