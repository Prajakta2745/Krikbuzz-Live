package com.krikbuzz.live.controller;

import com.krikbuzz.live.dto.chat.ChatListResponse;
import com.krikbuzz.live.dto.chat.ChatMessageDto;
import com.krikbuzz.live.dto.chat.ChatRequest;
import com.krikbuzz.live.security.UserPrincipal;
import com.krikbuzz.live.service.ChatService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/matches/{id}/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @GetMapping
    public ResponseEntity<ChatListResponse> getRecentMessages(@PathVariable String id) {
        return ResponseEntity.ok(chatService.getRecentMessages(id));
    }

    @PostMapping
    public ResponseEntity<ChatMessageDto> postMessage(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ChatRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(chatService.postMessage(id, principal.getId(), request));
    }
}
