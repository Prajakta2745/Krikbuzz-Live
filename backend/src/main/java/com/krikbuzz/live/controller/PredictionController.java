package com.krikbuzz.live.controller;

import com.krikbuzz.live.dto.prediction.PredictionRequest;
import com.krikbuzz.live.dto.prediction.PredictionResponse;
import com.krikbuzz.live.security.UserPrincipal;
import com.krikbuzz.live.service.PredictionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class PredictionController {

    private final PredictionService predictionService;

    @PostMapping("/api/matches/{id}/predictions")
    public ResponseEntity<PredictionResponse> submitPrediction(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PredictionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(predictionService.submitPrediction(id, principal.getId(), request));
    }

    @GetMapping("/api/matches/{id}/predictions/me")
    public ResponseEntity<List<PredictionResponse>> getMyPredictions(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(predictionService.getUserPredictions(id, principal.getId()));
    }

    @GetMapping("/api/predictions/me")
    public ResponseEntity<List<PredictionResponse>> getAllMyPredictions(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(predictionService.getAllUserPredictions(principal.getId()));
    }
}
