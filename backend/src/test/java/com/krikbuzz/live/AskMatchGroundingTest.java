package com.krikbuzz.live;

import com.krikbuzz.live.dto.ai.AskMatchResponse;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.entity.MatchStatus;
import com.krikbuzz.live.repository.MatchRepository;
import com.krikbuzz.live.service.AskMatchService;
import com.krikbuzz.live.service.BallService;
import com.krikbuzz.live.service.impl.AskMatchServiceImpl;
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
class AskMatchGroundingTest {

    @Autowired
    private MatchRepository matchRepository;

    @Autowired
    private BallService ballService;

    @Autowired
    private AskMatchService askMatchService;

    private String matchId;

    @BeforeEach
    void setup() {
        matchId = "ask-" + UUID.randomUUID().toString().substring(0, 8);
        matchRepository.save(Match.builder()
                .id(matchId).title("Grounded Test").teamA("IND").teamB("AUS")
                .status(MatchStatus.LIVE).currentInnings(1).maxOvers(20).createdAt(Instant.now()).build());

        // Complete over 1: Kohli scores 14 runs (4, 6, 1, 1, 0, 2)
        int[] runs = {4, 6, 1, 1, 0, 2};
        for (int r : runs) {
            ballService.recordDelivery(matchId, Ball.builder()
                    .batsman("V. Kohli").bowler("P. Cummins").runs(r).extras(0).legal(true).wicket(false).commentary("").build());
        }
    }

    @Test
    void answersStrictlyFromDatabaseMatchData() {
        AskMatchResponse topScorer = askMatchService.ask(matchId, "Who is the top scorer?");
        assertThat(topScorer.answer()).contains("V. Kohli").contains("14");

        AskMatchResponse lastOver = askMatchService.ask(matchId, "How many runs were scored in the last over?");
        assertThat(lastOver.answer()).contains("14");

        AskMatchResponse bowler = askMatchService.ask(matchId, "Who is bowling?");
        assertThat(bowler.answer()).contains("P. Cummins");

        AskMatchResponse wickets = askMatchService.ask(matchId, "How many wickets have fallen?");
        assertThat(wickets.answer()).contains("0");

        AskMatchResponse unknown = askMatchService.ask(matchId, "What is the weather humidity in Mumbai tomorrow?");
        assertThat(unknown.answer()).isEqualTo(AskMatchServiceImpl.UNAVAILABLE_MESSAGE);
    }
}
