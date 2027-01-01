package com.krikbuzz.live.websocket;

import com.krikbuzz.live.dto.match.BallDto;
import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.dto.match.WsBallEvent;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.service.ScoreboardService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class MatchWebSocketHandler extends TextWebSocketHandler {

    private final MatchEventBroadcaster broadcaster;
    private final BallRepository ballRepository;
    private final ScoreboardService scoreboardService;

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        String matchId = (String) session.getAttributes()
                .getOrDefault(WebSocketHandshakeInterceptor.ATTR_MATCH_ID, "demo");
        long sinceSeq = (long) session.getAttributes()
                .getOrDefault(WebSocketHandshakeInterceptor.ATTR_SINCE_SEQ, 0L);

        // Step 1: Register in REPLAYING mode BEFORE querying PostgreSQL so live balls aren't lost
        MatchEventBroadcaster.SessionState state = broadcaster.registerReplayingSession(matchId, session, sinceSeq);

        try {
            // Step 2: Replay missed active deliveries in ascending sequence order.
            // Cap initial load to latest 60 active balls, and reconnect replay to latest 120 missed balls
            // so clients reopening after days of continuous demo simulation never overload Render/Neon.
            List<Ball> missedBalls;
            if (sinceSeq <= 0L) {
                List<Ball> latestDesc = ballRepository.findTop60ByMatchIdAndUndoneFalseOrderBySeqDesc(matchId);
                missedBalls = new java.util.ArrayList<>(latestDesc);
                java.util.Collections.reverse(missedBalls);
            } else {
                List<Ball> missedDesc = ballRepository
                        .findTop120ByMatchIdAndUndoneFalseAndSeqGreaterThanOrderBySeqDesc(matchId, sinceSeq);
                missedBalls = new java.util.ArrayList<>(missedDesc);
                java.util.Collections.reverse(missedBalls);
            }
            ScoreboardDto currentScoreboard = null;
            try {
                currentScoreboard = scoreboardService.getScoreboard(matchId);
            } catch (Exception ex) {
                log.debug("Match {} scoreboard unavailable during WS connect: {}", matchId, ex.getMessage());
            }

            int replayedCount = 0;
            for (Ball ball : missedBalls) {
                BallDto dto = new BallDto(
                        ball.getId(),
                        ball.getMatchId(),
                        ball.getSeq(),
                        ball.getInnings(),
                        ball.getOver(),
                        ball.getBall(),
                        ball.getBatsman(),
                        ball.getNonStriker(),
                        ball.getBowler(),
                        ball.getRuns(),
                        ball.getExtras(),
                        ball.getExtraType() != null ? ball.getExtraType().name() : null,
                        ball.isLegal(),
                        ball.isWicket(),
                        ball.getDismissalType(),
                        ball.getPitchX(),
                        ball.getPitchY(),
                        ball.getWagonAngle(),
                        ball.getWagonDistance(),
                        ball.getCommentarySource() != null ? ball.getCommentarySource() : "INSTANT",
                        ball.getCommentary(),
                        ball.getCreatedAt()
                );
                // Only attach final scoreboard to the last replayed delivery to keep replay frames snappy
                boolean isLast = (replayedCount == missedBalls.size() - 1);
                broadcaster.sendReplayBall(state, WsBallEvent.from(dto, isLast ? currentScoreboard : null));
                replayedCount++;
            }

            // Step 3: Atomically drain queued live balls and transition to LIVE mode
            broadcaster.completeReplayAndGoLive(state, replayedCount);
            log.debug("WS connected match={} since={} replayed={} active={}",
                    matchId, sinceSeq, replayedCount, broadcaster.activeConnectionCount(matchId));
        } catch (Exception ex) {
            log.error("WS replay error for match={} session={}", matchId, session.getId(), ex);
            broadcaster.unregisterSession(matchId, session);
            try {
                if (session.isOpen()) {
                    session.close(CloseStatus.SERVER_ERROR);
                }
            } catch (Exception ignored) {
            }
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        String payload = message.getPayload();
        if ("ping".equalsIgnoreCase(payload.trim())) {
            try {
                synchronized (session) {
                    if (session.isOpen()) {
                        session.sendMessage(new TextMessage("{\"type\":\"pong\"}"));
                    }
                }
            } catch (Exception ignored) {
            }
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        String matchId = (String) session.getAttributes()
                .getOrDefault(WebSocketHandshakeInterceptor.ATTR_MATCH_ID, "demo");
        broadcaster.unregisterSession(matchId, session);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        String matchId = (String) session.getAttributes()
                .getOrDefault(WebSocketHandshakeInterceptor.ATTR_MATCH_ID, "demo");
        broadcaster.unregisterSession(matchId, session);
    }
}
