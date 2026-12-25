package com.krikbuzz.live;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.entity.MatchStatus;
import com.krikbuzz.live.repository.MatchRepository;
import com.krikbuzz.live.service.BallService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Verifies 50 concurrent WebSocket clients receive all replayed + live balls
 * with ZERO missing and ZERO duplicate sequence numbers.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class WebSocketLoadAndReplayTest {

    @LocalServerPort
    private int port;

    @Autowired
    private MatchRepository matchRepository;

    @Autowired
    private BallService ballService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fiftyConcurrentClientsReceiveEveryBallOnceInOrder() throws Exception {
        String matchId = "ws50-" + UUID.randomUUID().toString().substring(0, 8);
        matchRepository.save(Match.builder()
                .id(matchId).title("Load Test T20").teamA("IND").teamB("AUS")
                .status(MatchStatus.LIVE).currentInnings(1).maxOvers(20).createdAt(Instant.now()).build());

        // Seed 3 initial deliveries before clients connect
        for (int i = 0; i < 3; i++) {
            ballService.recordDelivery(matchId, Ball.builder()
                    .batsman("R. Sharma").bowler("M. Starc").runs(1).extras(0).legal(true).wicket(false).commentary("").build());
        }

        int clientCount = 50;
        int liveBallsToEmit = 5;
        int totalExpected = 3 + liveBallsToEmit;

        StandardWebSocketClient client = new StandardWebSocketClient();
        List<List<Long>> receivedByClient = Collections.synchronizedList(new ArrayList<>());
        List<WebSocketSession> openSessions = Collections.synchronizedList(new ArrayList<>());
        CountDownLatch allReplayed = new CountDownLatch(clientCount);
        CountDownLatch allCompleted = new CountDownLatch(clientCount);

        for (int i = 0; i < clientCount; i++) {
            List<Long> seqs = Collections.synchronizedList(new ArrayList<>());
            receivedByClient.add(seqs);

            String url = "ws://localhost:" + port + "/ws?matchId=" + matchId + "&since=0";
            WebSocketSession session = client.execute(new TextWebSocketHandler() {
                @Override
                protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
                    JsonNode node = objectMapper.readTree(message.getPayload());
                    String type = node.path("type").asText();
                    if ("ball".equals(type)) {
                        seqs.add(node.get("seq").asLong());
                        if (seqs.size() == totalExpected) {
                            allCompleted.countDown();
                        }
                    } else if ("replay_complete".equals(type)) {
                        allReplayed.countDown();
                    }
                }
            }, url).get(10, TimeUnit.SECONDS);
            openSessions.add(session);
        }

        assertThat(allReplayed.await(15, TimeUnit.SECONDS))
                .as("All 50 clients should finish initial replay")
                .isTrue();

        // Emit 5 live balls across all 50 active clients
        for (int i = 0; i < liveBallsToEmit; i++) {
            ballService.recordDelivery(matchId, Ball.builder()
                    .batsman("V. Kohli").bowler("P. Cummins").runs(4).extras(0).legal(true).wicket(false).commentary("").build());
        }

        assertThat(allCompleted.await(15, TimeUnit.SECONDS))
                .as("All 50 clients should receive all " + totalExpected + " balls")
                .isTrue();

        List<Long> expected = List.of(1L, 2L, 3L, 4L, 5L, 6L, 7L, 8L);
        for (int i = 0; i < clientCount; i++) {
            assertThat(receivedByClient.get(i))
                    .as("Client %d sequence stream must have no missing or duplicate balls", i)
                    .containsExactlyElementsOf(expected);
        }

        for (WebSocketSession s : openSessions) {
            if (s.isOpen()) s.close();
        }
    }
}
