package com.krikbuzz.live.controller;

import com.krikbuzz.live.dto.common.SimulatorTriggerRequest;
import com.krikbuzz.live.dto.common.SimulatorTriggerResponse;
import com.krikbuzz.live.service.SimulatorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/matches/{id}/simulate")
@RequiredArgsConstructor
public class SimulatorController {

    private final SimulatorService simulatorService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SimulatorTriggerResponse> simulate(
            @PathVariable String id,
            @Valid @RequestBody(required = false) SimulatorTriggerRequest request
    ) {
        int count = request != null ? request.resolvedCount() : 1;
        return ResponseEntity.ok(simulatorService.simulateMultipleBalls(id, count));
    }
}
