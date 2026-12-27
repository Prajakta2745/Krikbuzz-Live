package com.krikbuzz.live;

import com.krikbuzz.live.dto.prediction.LeaderboardResponse;
import com.krikbuzz.live.dto.prediction.PredictionRequest;
import com.krikbuzz.live.dto.prediction.PredictionResponse;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.entity.MatchStatus;
import com.krikbuzz.live.entity.PredictionBucket;
import com.krikbuzz.live.entity.Role;
import com.krikbuzz.live.entity.User;
import com.krikbuzz.live.exception.BadRequestException;
import com.krikbuzz.live.exception.ConflictException;
import com.krikbuzz.live.repository.MatchRepository;
import com.krikbuzz.live.repository.PredictionPointTransactionRepository;
import com.krikbuzz.live.repository.UserRepository;
import com.krikbuzz.live.service.BallService;
import com.krikbuzz.live.service.LeaderboardService;
import com.krikbuzz.live.service.PredictionService;
import com.krikbuzz.live.service.impl.PredictionServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class PredictionEngineTest {

    @Autowired
    private MatchRepository matchRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PredictionService predictionService;

    @Autowired
    private LeaderboardService leaderboardService;

    @Autowired
    private BallService ballService;

    @Autowired
    private PredictionPointTransactionRepository pointTransactionRepository;

    private String matchId;
    private User fan1;
    private User fan2;
    private User fan3;

    @BeforeEach
    void setup() {
        matchId = "pred-" + UUID.randomUUID().toString().substring(0, 8);
        matchRepository.save(Match.builder()
                .id(matchId).title("Prediction Match").teamA("IND").teamB("AUS")
                .status(MatchStatus.LIVE).currentInnings(1).maxOvers(20).createdAt(Instant.now()).build());

        fan1 = userRepository.save(User.builder()
                .name("Exact Fan").email(UUID.randomUUID() + "@test.local").passwordHash("hash").role(Role.FAN).build());
        fan2 = userRepository.save(User.builder()
                .name("Adjacent Fan").email(UUID.randomUUID() + "@test.local").passwordHash("hash").role(Role.FAN).build());
        fan3 = userRepository.save(User.builder()
                .name("Miss Fan").email(UUID.randomUUID() + "@test.local").passwordHash("hash").role(Role.FAN).build());
    }

    @Test
    void duplicatePredictionThrowsConflict() {
        predictionService.submitPrediction(matchId, fan1.getId(), new PredictionRequest(1, 1, "6-10"));
        assertThatThrownBy(() ->
                predictionService.submitPrediction(matchId, fan1.getId(), new PredictionRequest(1, 1, "11+"))
        ).isInstanceOf(ConflictException.class);
    }

    @Test
    void scoringAwardsExact10Adjacent3AndMiss0AndLocksStartedOver() {
        // Fan1 picks 6-10 (exact), Fan2 picks 0-5 (adjacent), Fan3 picks 11+ (adjacent) -> let's test exact vs miss!
        // Actual runs in over 1 = 1 + 1 + 0 + 1 + 0 + 1 = 4 runs (bucket "0-5")
        predictionService.submitPrediction(matchId, fan1.getId(), new PredictionRequest(1, 1, "0-5"));   // EXACT = 10
        predictionService.submitPrediction(matchId, fan2.getId(), new PredictionRequest(1, 1, "6-10"));  // ADJACENT = 3
        predictionService.submitPrediction(matchId, fan3.getId(), new PredictionRequest(1, 1, "11+"));   // MISS = 0

        int[] runs = {1, 1, 0, 1, 0, 1};
        for (int i = 0; i < runs.length; i++) {
            ballService.recordDelivery(matchId, Ball.builder()
                    .batsman("R. Sharma").bowler("M. Starc").runs(runs[i]).extras(0).legal(true).wicket(false).commentary("").build());
            if (i == 0) {
                // Once ball 1 of over 1 is bowled, over 1 MUST be locked!
                assertThatThrownBy(() ->
                        predictionService.submitPrediction(matchId, fan1.getId(), new PredictionRequest(1, 1, "0-5"))
                ).isInstanceOf(BadRequestException.class);
            }
        }

        // Calling scoreOver again MUST be idempotent and award zero additional points
        int rescored = predictionService.scoreOver(matchId, 1, 1);
        assertThat(rescored).isZero();

        PredictionResponse p1 = predictionService.getUserPredictions(matchId, fan1.getId()).get(0);
        PredictionResponse p2 = predictionService.getUserPredictions(matchId, fan2.getId()).get(0);
        PredictionResponse p3 = predictionService.getUserPredictions(matchId, fan3.getId()).get(0);
        assertThat(p1.actualRuns()).isEqualTo(4);
        assertThat(p1.status()).isEqualTo("CORRECT");
        assertThat(p1.resultMessage()).isEqualTo(PredictionServiceImpl.MSG_CORRECT);
        assertThat(p2.status()).isEqualTo("ADJACENT");
        assertThat(p2.resultMessage()).isEqualTo(PredictionServiceImpl.MSG_ADJACENT);
        assertThat(p3.status()).isEqualTo("MISSED");
        assertThat(p3.resultMessage()).isEqualTo(PredictionServiceImpl.MSG_MISSED);

        // Verify cross-match history endpoint service returns persisted prediction with match title
        assertThat(predictionService.getAllUserPredictions(fan1.getId()))
                .anyMatch(p -> matchId.equals(p.matchId()) && "Prediction Match".equals(p.matchTitle()));

        // Verify point transaction ledger recorded each awarded prediction exactly once
        assertThat(pointTransactionRepository.findAll())
                .filteredOn(tx -> matchId.equals(tx.getMatchId()))
                .hasSize(3);

        LeaderboardResponse lb = leaderboardService.getLeaderboard(matchId);
        assertThat(lb.leaderboard()).hasSize(3);
        assertThat(lb.leaderboard().get(0).userId()).isEqualTo(fan1.getId());
        assertThat(lb.leaderboard().get(0).totalPoints()).isEqualTo(10);
        assertThat(lb.leaderboard().get(0).exactHits()).isEqualTo(1);
        assertThat(lb.leaderboard().get(0).missedPredictions()).isZero();
        assertThat(lb.leaderboard().get(1).userId()).isEqualTo(fan2.getId());
        assertThat(lb.leaderboard().get(1).totalPoints()).isEqualTo(3);
        assertThat(lb.leaderboard().get(1).adjacentHits()).isEqualTo(1);
        assertThat(lb.leaderboard().get(2).userId()).isEqualTo(fan3.getId());
        assertThat(lb.leaderboard().get(2).totalPoints()).isZero();
        assertThat(lb.leaderboard().get(2).missedPredictions()).isEqualTo(1);

        // Overall leaderboard includes the match participants in descending point order
        LeaderboardResponse overall = leaderboardService.getOverallLeaderboard();
        assertThat(overall.matchId()).isEqualTo("overall");
        assertThat(overall.leaderboard())
                .anyMatch(e -> fan1.getId().equals(e.userId()) && e.totalPoints() == 10);
    }

    @Test
    void bucketPointsMatrixIsCorrect() {
        assertThat(PredictionBucket.calculatePoints("0-5", 3)).isEqualTo(10);
        assertThat(PredictionBucket.calculatePoints("6-10", 3)).isEqualTo(3);
        assertThat(PredictionBucket.calculatePoints("11+", 3)).isEqualTo(0);
        assertThat(PredictionBucket.calculatePoints("6-10", 8)).isEqualTo(10);
        assertThat(PredictionBucket.calculatePoints("11+", 14)).isEqualTo(10);
        assertThat(PredictionBucket.calculatePoints("0-5", 14)).isEqualTo(0);
    }
}
