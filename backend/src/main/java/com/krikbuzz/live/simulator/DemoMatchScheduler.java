package com.krikbuzz.live.simulator;

import com.krikbuzz.live.service.SimulatorService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Centralized single-stream demo match simulator.
 * Runs automatically when backend boots, independent of connected clients.
 * Guarded by a database-backed lease so horizontal replicas never emit duplicate balls.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.simulator.enabled", havingValue = "true", matchIfMissing = true)
public class DemoMatchScheduler {

    private final SimulatorService simulatorService;

    @Value("${app.simulator.match-id:demo}")
    private String demoMatchId;

    @Scheduled(initialDelay = 2500L, fixedRateString = "${app.simulator.interval-ms:3000}")
    public void tick() {
        try {
            if (!simulatorService.tryAcquireLease(demoMatchId)) {
                log.trace("Skipping simulator tick — another instance holds the lease for {}", demoMatchId);
                return;
            }
            simulatorService.simulateNextBall(demoMatchId);
        } catch (Exception ex) {
            log.warn("Simulator tick failed for match={}: {}", demoMatchId, ex.getMessage());
        }
    }
}
