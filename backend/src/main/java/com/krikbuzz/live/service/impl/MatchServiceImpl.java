package com.krikbuzz.live.service.impl;

import com.krikbuzz.live.dto.match.MatchSummaryDto;
import com.krikbuzz.live.dto.match.MatchesResponse;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.entity.MatchStatus;
import com.krikbuzz.live.entity.SimulatorLock;
import com.krikbuzz.live.exception.ResourceNotFoundException;
import com.krikbuzz.live.repository.MatchRepository;
import com.krikbuzz.live.repository.SimulatorLockRepository;
import com.krikbuzz.live.service.MatchService;
import com.krikbuzz.live.util.CricketMath;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MatchServiceImpl implements MatchService {

    private final MatchRepository matchRepository;
    private final SimulatorLockRepository simulatorLockRepository;

    @Override
    @Transactional(readOnly = true)
    public MatchesResponse listMatches() {
        List<MatchSummaryDto> matches = matchRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toSummary)
                .toList();
        return new MatchesResponse(matches);
    }

    @Override
    @Transactional(readOnly = true)
    public Match getMatchOrThrow(String matchId) {
        return matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));
    }

    @Override
    @Transactional(readOnly = true)
    public MatchSummaryDto getMatchSummary(String matchId) {
        return toSummary(getMatchOrThrow(matchId));
    }

    @Override
    @Transactional
    public void ensureDemoMatchExists() {
        if (!matchRepository.existsById("demo")) {
            Match demo = Match.builder()
                    .id("demo")
                    .title("IND vs AUS — Neon Trophy T20")
                    .teamA("IND")
                    .teamB("AUS")
                    .status(MatchStatus.LIVE)
                    .currentInnings(1)
                    .currentScore(0)
                    .wickets(0)
                    .legalBalls(0)
                    .maxOvers(20)
                    .seriesName("Neon Trophy T20 Series 2026")
                    .venue("Neon Arena, Mumbai")
                    .matchDate(Instant.now())
                    .currentStriker("R. Sharma")
                    .currentNonStriker("S. Gill")
                    .currentBowler("M. Starc")
                    .createdAt(Instant.now())
                    .build();
            matchRepository.save(demo);
        }
        if (!simulatorLockRepository.existsById("demo")) {
            simulatorLockRepository.save(SimulatorLock.builder()
                    .matchId("demo")
                    .ownerId("none")
                    .lockedUntil(Instant.EPOCH)
                    .updatedAt(Instant.now())
                    .build());
        }
    }

    private MatchSummaryDto toSummary(Match m) {
        return new MatchSummaryDto(
                m.getId(),
                m.getTitle(),
                m.getTeamA(),
                m.getTeamB(),
                m.getStatus().name(),
                m.getCurrentInnings(),
                m.getCurrentScore(),
                m.getWickets(),
                m.getLegalBalls(),
                CricketMath.formatOvers(m.getLegalBalls()),
                CricketMath.calculateRunRate(m.getCurrentScore(), m.getLegalBalls()),
                m.getTarget(),
                m.getMaxOvers(),
                m.getSeriesName(),
                m.getVenue(),
                m.getMatchDate(),
                m.getResultText(),
                m.getCreatedAt()
        );
    }
}
