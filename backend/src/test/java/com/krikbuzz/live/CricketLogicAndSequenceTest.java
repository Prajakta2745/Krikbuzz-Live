package com.krikbuzz.live;

import com.krikbuzz.live.dto.match.BallsResponse;
import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.ExtraType;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.entity.MatchStatus;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.repository.MatchRepository;
import com.krikbuzz.live.service.BallService;
import com.krikbuzz.live.util.CricketMath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class CricketLogicAndSequenceTest {

    @Autowired
    private MatchRepository matchRepository;

    @Autowired
    private BallRepository ballRepository;

    @Autowired
    private BallService ballService;

    private String matchId;

    @BeforeEach
    void setup() {
        matchId = "seq-" + UUID.randomUUID().toString().substring(0, 8);
        matchRepository.save(Match.builder()
                .id(matchId)
                .title("Test T20")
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
    }

    @Test
    void legalAndIllegalDeliveriesCalculateOversScoreAndRunRateCorrectly() {
        // Ball 1: FOUR (legal) -> 4/0 in 0.1
        ScoreboardDto s1 = ballService.recordDelivery(matchId, Ball.builder()
                .batsman("V. Kohli").bowler("M. Starc").runs(4).extras(0).legal(true).wicket(false).commentary("").build());
        assertThat(s1.currentScore()).isEqualTo(4);
        assertThat(s1.legalBalls()).isEqualTo(1);
        assertThat(s1.overs()).isEqualTo("0.1");
        assertThat(s1.latestSeq()).isEqualTo(1L);

        // Ball 2: WIDE (illegal) -> 5/0, still 0.1 overs!
        ScoreboardDto s2 = ballService.recordDelivery(matchId, Ball.builder()
                .batsman("V. Kohli").bowler("M. Starc").runs(0).extras(1).extraType(ExtraType.WIDE).legal(false).wicket(false).commentary("").build());
        assertThat(s2.currentScore()).isEqualTo(5);
        assertThat(s2.legalBalls()).isEqualTo(1);
        assertThat(s2.overs()).isEqualTo("0.1");
        assertThat(s2.latestSeq()).isEqualTo(2L);

        // Ball 3: NO-BALL + 1 run (illegal) -> 7/0, still 0.1 overs!
        ScoreboardDto s3 = ballService.recordDelivery(matchId, Ball.builder()
                .batsman("V. Kohli").bowler("M. Starc").runs(1).extras(1).extraType(ExtraType.NO_BALL).legal(false).wicket(false).commentary("").build());
        assertThat(s3.currentScore()).isEqualTo(7);
        assertThat(s3.legalBalls()).isEqualTo(1);
        assertThat(s3.overs()).isEqualTo("0.1");
        assertThat(s3.latestSeq()).isEqualTo(3L);

        // Ball 4: Wicket (legal) -> 7/1 in 0.2
        ScoreboardDto s4 = ballService.recordDelivery(matchId, Ball.builder()
                .batsman("V. Kohli").bowler("M. Starc").runs(0).extras(0).legal(true).wicket(true).dismissalType("bowled").commentary("").build());
        assertThat(s4.currentScore()).isEqualTo(7);
        assertThat(s4.wickets()).isEqualTo(1);
        assertThat(s4.legalBalls()).isEqualTo(2);
        assertThat(s4.overs()).isEqualTo("0.2");
        assertThat(s4.runRate()).isEqualTo(CricketMath.calculateRunRate(7, 2));

        // Replay since seq=2 returns seq 3 and 4 in ascending order
        BallsResponse replay = ballService.getBallsSince(matchId, 2);
        assertThat(replay.balls()).hasSize(2);
        assertThat(replay.balls().get(0).seq()).isEqualTo(3L);
        assertThat(replay.balls().get(1).seq()).isEqualTo(4L);
    }

    @Test
    void cricketMathFormatsOversProperly() {
        assertThat(CricketMath.formatOvers(0)).isEqualTo("0.0");
        assertThat(CricketMath.formatOvers(6)).isEqualTo("1.0");
        assertThat(CricketMath.formatOvers(110)).isEqualTo("18.2");
        assertThat(CricketMath.calculateRunRate(156, 110)).isEqualTo(8.51);
    }
}
