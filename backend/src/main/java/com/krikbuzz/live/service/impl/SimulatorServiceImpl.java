package com.krikbuzz.live.service.impl;

import com.krikbuzz.live.dto.common.SimulatorTriggerResponse;
import com.krikbuzz.live.dto.match.BallDto;
import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.repository.SimulatorLockRepository;
import com.krikbuzz.live.service.BallService;
import com.krikbuzz.live.service.MatchService;
import com.krikbuzz.live.service.SimulatorService;
import com.krikbuzz.live.simulator.CricketDeliveryGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class SimulatorServiceImpl implements SimulatorService {

    private final MatchService matchService;
    private final BallService ballService;
    private final BallRepository ballRepository;
    private final SimulatorLockRepository simulatorLockRepository;
    private final CricketDeliveryGenerator deliveryGenerator;

    private final String instanceId = "sim-" + UUID.randomUUID().toString().substring(0, 8);

    @Value("${app.simulator.lease-seconds:10}")
    private long leaseSeconds;

    @Override
    @Transactional
    public BallDto simulateNextBall(String matchId) {
        Match match = matchService.getMatchOrThrow(matchId);
        Ball generated = deliveryGenerator.generateNextDelivery(match);
        ballService.recordDelivery(matchId, generated);
        return ballRepository.findTopByMatchIdOrderBySeqDesc(matchId)
                .map(ballService::toDto)
                .orElseThrow();
    }

    @Override
    public SimulatorTriggerResponse simulateMultipleBalls(String matchId, int count) {
        int safeCount = Math.max(1, Math.min(30, count));
        List<BallDto> created = new ArrayList<>(safeCount);
        ScoreboardDto latestScoreboard = null;
        for (int i = 0; i < safeCount; i++) {
            Match match = matchService.getMatchOrThrow(matchId);
            Ball generated = deliveryGenerator.generateNextDelivery(match);
            latestScoreboard = ballService.recordDelivery(matchId, generated);
            ballRepository.findTopByMatchIdOrderBySeqDesc(matchId)
                    .map(ballService::toDto)
                    .ifPresent(created::add);
        }
        return new SimulatorTriggerResponse(matchId, created.size(), created, latestScoreboard);
    }

    @Override
    @Transactional
    public boolean tryAcquireLease(String matchId) {
        matchService.ensureDemoMatchExists();
        Instant now = Instant.now();
        Instant lockedUntil = now.plusSeconds(Math.max(4, leaseSeconds));
        int updated = simulatorLockRepository.tryAcquireOrRenewLease(matchId, instanceId, now, lockedUntil);
        return updated == 1;
    }
}
