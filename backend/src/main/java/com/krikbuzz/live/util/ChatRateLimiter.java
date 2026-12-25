package com.krikbuzz.live.util;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Sliding-window per-user rate limiter for fan chat (default: 5 messages / 10 seconds).
 */
@Component
public class ChatRateLimiter {

    private final int maxMessages;
    private final long windowMillis;
    private final ConcurrentHashMap<String, Deque<Long>> userTimestamps = new ConcurrentHashMap<>();

    public ChatRateLimiter(
            @Value("${app.chat.max-messages-per-window:5}") int maxMessages,
            @Value("${app.chat.window-seconds:10}") long windowSeconds
    ) {
        this.maxMessages = maxMessages;
        this.windowMillis = windowSeconds * 1000L;
    }

    public boolean allow(String userId) {
        long now = Instant.now().toEpochMilli();
        Deque<Long> deque = userTimestamps.computeIfAbsent(userId, k -> new ArrayDeque<>());
        synchronized (deque) {
            long cutoff = now - windowMillis;
            while (!deque.isEmpty() && deque.peekFirst() <= cutoff) {
                deque.pollFirst();
            }
            if (deque.size() >= maxMessages) {
                return false;
            }
            deque.addLast(now);
            return true;
        }
    }

    public void reset(String userId) {
        userTimestamps.remove(userId);
    }

    public void resetAll() {
        userTimestamps.clear();
    }
}
