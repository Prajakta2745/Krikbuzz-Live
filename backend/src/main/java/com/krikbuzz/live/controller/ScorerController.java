package com.krikbuzz.live.controller;

import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.dto.scorer.ManualScoreRequest;
import com.krikbuzz.live.dto.scorer.ScorerActionDtos.*;
import com.krikbuzz.live.security.UserPrincipal;
import com.krikbuzz.live.service.ScorerService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/matches/{id}/scorer")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class ScorerController {

    private final ScorerService scorerService;

    @PostMapping("/ball")
    public ResponseEntity<ScoreboardDto> recordBall(
            @PathVariable String id,
            @Valid @RequestBody ManualScoreRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(scorerService.recordManualDelivery(id, request, principal));
    }

    @PostMapping("/undo")
    public ResponseEntity<ScoreboardDto> undoLastBall(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(scorerService.undoLastDelivery(id, principal));
    }

    @PostMapping("/swap-strike")
    public ResponseEntity<ScoreboardDto> swapStrike(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(scorerService.swapStrike(id, principal));
    }

    @PostMapping("/players")
    public ResponseEntity<ScoreboardDto> selectPlayers(
            @PathVariable String id,
            @RequestBody PlayerSelectionRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(scorerService.selectPlayers(id, request, principal));
    }

    @PostMapping("/innings")
    public ResponseEntity<ScoreboardDto> manageInnings(
            @PathVariable String id,
            @RequestBody InningsActionRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(scorerService.manageInnings(id, request, principal));
    }

    @GetMapping("/roster")
    public ResponseEntity<RosterDto> getRoster(@PathVariable String id) {
        return ResponseEntity.ok(scorerService.getRoster(id));
    }

    @GetMapping("/audit")
    public ResponseEntity<List<AuditLogDto>> getAuditLogs(@PathVariable String id) {
        return ResponseEntity.ok(scorerService.getAuditLogs(id));
    }
}
