package com.krikbuzz.live;

import com.krikbuzz.live.dto.match.BallDto;
import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.entity.MatchStatus;
import com.krikbuzz.live.entity.NotificationEvent;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.repository.MatchRepository;
import com.krikbuzz.live.repository.NotificationEventRepository;
import com.krikbuzz.live.service.BallService;
import com.krikbuzz.live.service.SimulatorService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Regression test for jakarta.persistence.TransactionRequiredException during
 * TransactionSynchronization.afterCommit() -> NotificationServiceImpl.emitOnce() -> saveAndFlush().
 */
@SpringBootTest
@ActiveProfiles("test")
class SimulatorTransactionRegressionTest {

    @Autowired
    private MatchRepository matchRepository;

    @Autowired
    private BallRepository ballRepository;

    @Autowired
    private NotificationEventRepository notificationEventRepository;

    @Autowired
    private SimulatorService simulatorService;

    @Autowired
    private BallService ballService;

    @Test
    void firstSimulatedBallAndWicketPersistNotificationsAfterCommitWithoutTransactionException() {
        String matchId = "tx-" + UUID.randomUUID().toString().substring(0, 8);
        matchRepository.save(Match.builder()
                .id(matchId)
                .title("TX Regression T20")
                .teamA("IND")
                .teamB("AUS")
                .status(MatchStatus.LIVE)
                .currentInnings(1)
                .currentScore(0)
                .wickets(0)
                .legalBalls(0)
                .maxOvers(20)
                .createdAt(Instant.now())
                .build());

        // Ball 1 via SimulatorServiceImpl.simulateNextBall (@Transactional -> afterCommit -> emitOnce MATCH_STARTED)
        BallDto firstBall = simulatorService.simulateNextBall(matchId);
        assertThat(firstBall.seq()).isEqualTo(1L);

        // Ball 2: Wicket via BallService.recordDelivery (@Transactional -> afterCommit -> emitOnce WICKET)
        ScoreboardDto afterWicket = ballService.recordDelivery(matchId, Ball.builder()
                .batsman("V. Kohli")
                .bowler("M. Starc")
                .runs(0)
                .extras(0)
                .legal(true)
                .wicket(true)
                .dismissalType("bowled")
                .commentary("")
                .build());
        assertThat(afterWicket.latestSeq()).isEqualTo(2L);
        assertThat(afterWicket.wickets()).isGreaterThanOrEqualTo(1);

        // Ball 3 via SimulatorServiceImpl.simulateNextBall -> strictly increasing sequence numbers
        BallDto thirdBall = simulatorService.simulateNextBall(matchId);
        assertThat(thirdBall.seq()).isEqualTo(3L);

        List<Ball> storedBalls = ballRepository.findByMatchIdOrderBySeqAsc(matchId);
        assertThat(storedBalls).extracting(Ball::getSeq).containsExactly(1L, 2L, 3L);

        // Verify post-commit notification rows were actually persisted in DB (not suppressed/dropped)
        List<NotificationEvent> events = notificationEventRepository.findTop30ByMatchIdOrderByCreatedAtDesc(matchId);
        assertThat(events).extracting(NotificationEvent::getEventType)
                .contains("MATCH_STARTED", "WICKET");
    }
}
