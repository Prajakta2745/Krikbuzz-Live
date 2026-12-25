package com.krikbuzz.live.controller;

import com.krikbuzz.live.dto.ai.AskMatchRequest;
import com.krikbuzz.live.dto.ai.AskMatchResponse;
import com.krikbuzz.live.service.AskMatchService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/matches/{id}/ask")
@RequiredArgsConstructor
public class AskMatchController {

    private final AskMatchService askMatchService;

    @PostMapping
    public ResponseEntity<AskMatchResponse> ask(
            @PathVariable String id,
            @Valid @RequestBody AskMatchRequest request
    ) {
        return ResponseEntity.ok(askMatchService.ask(id, request.question()));
    }
}
