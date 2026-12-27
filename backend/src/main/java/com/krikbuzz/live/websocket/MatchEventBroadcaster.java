package com.krikbuzz.live.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.live.dto.chat.ChatMessageDto;
import com.krikbuzz.live.dto.match.WsBallEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;

/**
 * Thread-safe WebSocket broadcaster implementing race-free replay/live transition.
 *
 * Protocol:
 * 1. Register session in REPLAYING mode with a pending live queue before querying DB.
 * 2. Stream missing DB balls with seq > since in ascending order.
 * 3. Inside per-session monitor, drain pending live queue (deduplicating seq <= lastSentSeq)
 *    and atomically switch session to LIVE mode.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MatchEventBroadcaster {

    private final ObjectMapper objectMapper;

    private final ConcurrentHashMap<String, Set<SessionState>> sessionsByMatch = new ConcurrentHashMap<>();

    public SessionState registerReplayingSession(String matchId, WebSocketSession session, long sinceSeq) {
        SessionState state = new SessionState(matchId, session, sinceSeq);
        sessionsByMatch
                .computeIfAbsent(matchId, k -> ConcurrentHashMap.newKeySet())
                .add(state);
        return state;
    }

    public void unregisterSession(String matchId, WebSocketSession session) {
        Set<SessionState> states = sessionsByMatch.get(matchId);
        if (states != null) {
            states.removeIf(s -> s.session.getId().equals(session.getId()));
            if (states.isEmpty()) {
                sessionsByMatch.remove(matchId);
            }
        }
    }

    public void sendReplayBall(SessionState state, WsBallEvent event) {
        synchronized (state.lock) {
            if (event.seq() <= state.lastSentSeq) {
                return;
            }
            sendJson(state.session, event);
            state.lastSentSeq = event.seq();
        }
    }

    public void completeReplayAndGoLive(SessionState state, int replayedCount) {
        synchronized (state.lock) {
            // Drain any live events buffered while DB replay was executing
            WsBallEvent queued;
            while ((queued = state.pendingLiveBalls.poll()) != null) {
                if (queued.seq() > state.lastSentSeq) {
                    sendJson(state.session, queued);
                    state.lastSentSeq = queued.seq();
                }
            }
            state.replaying = false;

            Map<String, Object> ack = new LinkedHashMap<>();
            ack.put("type", "replay_complete");
            ack.put("matchId", state.matchId);
            ack.put("lastSeq", state.lastSentSeq);
            ack.put("replayedCount", replayedCount);
            sendJson(state.session, ack);

            // Flush any non-ball messages queued during replay
            String raw;
            while ((raw = state.pendingRawEvents.poll()) != null) {
                sendRaw(state.session, raw);
            }
        }
    }

    public void broadcastBall(String matchId, WsBallEvent event) {
        Set<SessionState> states = sessionsByMatch.get(matchId);
        if (states == null || states.isEmpty()) {
            return;
        }
        String json = toJson(event);
        if (json == null) {
            return;
        }
        for (SessionState state : states) {
            if (!state.session.isOpen()) {
                unregisterSession(matchId, state.session);
                continue;
            }
            synchronized (state.lock) {
                if (state.replaying) {
                    state.pendingLiveBalls.add(event);
                } else if (event.seq() > state.lastSentSeq) {
                    sendRaw(state.session, json);
                    state.lastSentSeq = event.seq();
                }
            }
        }
    }

    public void broadcastCommentaryUpdate(String matchId, long seq, String commentary) {
        Map<String, Object> payload = Map.of(
                "type", "commentary_update",
                "matchId", matchId,
                "seq", seq,
                "commentary", commentary,
                "source", "AI"
        );
        broadcastAuxEvent(matchId, payload);
    }

    public void broadcastBallUndone(String matchId, long undoneSeq, com.krikbuzz.live.dto.match.ScoreboardDto scoreboard) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", "ball_undone");
        payload.put("matchId", matchId);
        payload.put("seq", undoneSeq);
        payload.put("scoreboard", scoreboard);
        broadcastAuxEvent(matchId, payload);
    }

    public void broadcastScoreboardUpdate(String matchId, com.krikbuzz.live.dto.match.ScoreboardDto scoreboard) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", "scoreboard_update");
        payload.put("matchId", matchId);
        payload.put("scoreboard", scoreboard);
        broadcastAuxEvent(matchId, payload);
    }

    public void broadcastNotification(String matchId, com.krikbuzz.live.dto.notification.NotificationDtos.NotificationEventDto notification) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", "notification");
        payload.put("matchId", matchId);
        payload.put("notification", notification);
        broadcastAuxEvent(matchId, payload);
    }

    public void broadcastSummaryReady(String matchId, int innings, String summaryType) {
        Map<String, Object> payload = Map.of(
                "type", "summary_ready",
                "matchId", matchId,
                "innings", innings,
                "summaryType", summaryType
        );
        broadcastAuxEvent(matchId, payload);
    }

    public void broadcastChat(String matchId, ChatMessageDto message) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", "chat");
        payload.put("matchId", matchId);
        payload.put("message", message);
        broadcastAuxEvent(matchId, payload);
    }

    public void broadcastLeaderboardUpdated(String matchId, int innings, int completedOver) {
        Map<String, Object> payload = Map.of(
                "type", "leaderboard_updated",
                "matchId", matchId,
                "innings", innings,
                "over", completedOver
        );
        broadcastAuxEvent(matchId, payload);
    }

    public void dispatchRawJsonToLocalSessions(String matchId, String json) {
        Set<SessionState> states = sessionsByMatch.get(matchId);
        if (states == null || states.isEmpty()) {
            return;
        }
        for (SessionState state : states) {
            synchronized (state.lock) {
                if (state.replaying) {
                    state.pendingRawEvents.add(json);
                } else {
                    sendRaw(state.session, json);
                }
            }
        }
    }

    public int activeConnectionCount(String matchId) {
        Set<SessionState> states = sessionsByMatch.get(matchId);
        return states == null ? 0 : states.size();
    }

    public int totalActiveConnections() {
        return sessionsByMatch.values().stream().mapToInt(Set::size).sum();
    }

    private void broadcastAuxEvent(String matchId, Object payload) {
        Set<SessionState> states = sessionsByMatch.get(matchId);
        if (states == null || states.isEmpty()) {
            return;
        }
        String json = toJson(payload);
        if (json == null) {
            return;
        }
        dispatchRawJsonToLocalSessions(matchId, json);
    }

    private void sendJson(WebSocketSession session, Object payload) {
        String json = toJson(payload);
        if (json != null) {
            sendRaw(session, json);
        }
    }

    private void sendRaw(WebSocketSession session, String json) {
        if (!session.isOpen()) {
            return;
        }
        try {
            synchronized (session) {
                if (session.isOpen()) {
                    session.sendMessage(new TextMessage(json));
                }
            }
        } catch (IOException | IllegalStateException ex) {
            log.debug("Failed sending WS frame to session {}: {}", session.getId(), ex.getMessage());
        }
    }

    private String toJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception ex) {
            log.warn("WS serialization failure: {}", ex.getMessage());
            return null;
        }
    }

    public static final class SessionState {
        final String matchId;
        final WebSocketSession session;
        final Object lock = new Object();
        final Queue<WsBallEvent> pendingLiveBalls = new ConcurrentLinkedQueue<>();
        final Queue<String> pendingRawEvents = new ConcurrentLinkedQueue<>();
        boolean replaying = true;
        long lastSentSeq;

        SessionState(String matchId, WebSocketSession session, long sinceSeq) {
            this.matchId = matchId;
            this.session = session;
            this.lastSentSeq = Math.max(0L, sinceSeq);
        }
    }
}
