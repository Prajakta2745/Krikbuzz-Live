package com.krikbuzz.live.service.impl;

import com.krikbuzz.live.dto.ai.ModerationResult;
import com.krikbuzz.live.dto.chat.ChatListResponse;
import com.krikbuzz.live.dto.chat.ChatMessageDto;
import com.krikbuzz.live.dto.chat.ChatRequest;
import com.krikbuzz.live.entity.ChatMessage;
import com.krikbuzz.live.entity.User;
import com.krikbuzz.live.exception.ModerationRejectedException;
import com.krikbuzz.live.exception.RateLimitExceededException;
import com.krikbuzz.live.exception.ResourceNotFoundException;
import com.krikbuzz.live.repository.ChatMessageRepository;
import com.krikbuzz.live.repository.UserRepository;
import com.krikbuzz.live.service.ChatService;
import com.krikbuzz.live.service.MatchService;
import com.krikbuzz.live.service.ModerationService;
import com.krikbuzz.live.util.AdminTelemetryTracker;
import com.krikbuzz.live.util.ChatRateLimiter;
import com.krikbuzz.live.websocket.MatchEventBroadcaster;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ChatServiceImpl implements ChatService {

    private final MatchService matchService;
    private final UserRepository userRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ChatRateLimiter chatRateLimiter;
    private final ModerationService moderationService;
    private final AdminTelemetryTracker telemetryTracker;
    private final MatchEventBroadcaster broadcaster;

    @Override
    @Transactional(readOnly = true)
    public ChatListResponse getRecentMessages(String matchId) {
        matchService.getMatchOrThrow(matchId);
        List<ChatMessage> desc = chatMessageRepository.findRecentByMatchIdWithUser(matchId);
        List<ChatMessage> asc = new ArrayList<>(desc);
        Collections.reverse(asc);
        List<ChatMessageDto> dtos = asc.stream()
                .map(c -> new ChatMessageDto(
                        c.getId(),
                        c.getMatchId(),
                        c.getUserId(),
                        c.getUser() != null ? c.getUser().getName() : "Fan",
                        c.getUser() != null ? c.getUser().getRole().name() : "FAN",
                        c.getText(),
                        c.getCreatedAt()
                ))
                .toList();
        return new ChatListResponse(dtos);
    }

    @Override
    @Transactional
    public ChatMessageDto postMessage(String matchId, String userId, ChatRequest request) {
        matchService.getMatchOrThrow(matchId);
        String cleanText = request.text().trim();

        // Step 2: Rate limit check (5 messages / 10 seconds per user)
        if (!chatRateLimiter.allow(userId)) {
            telemetryTracker.recordRateLimit(matchId, userId, cleanText);
            throw new RateLimitExceededException("Slow down! Maximum 5 messages every 10 seconds.");
        }

        // Step 3: AI moderation check -> HTTP 422 on abusive content
        ModerationResult moderation = moderationService.moderateMessage(cleanText);
        if (!moderation.allowed()) {
            String reason = moderation.reason() != null ? moderation.reason() : "Message rejected by AI moderation";
            telemetryTracker.recordModerationBlock(matchId, userId, reason, cleanText);
            throw new ModerationRejectedException(reason);
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Step 4: Save approved message
        ChatMessage saved = chatMessageRepository.save(ChatMessage.builder()
                .userId(user.getId())
                .matchId(matchId)
                .text(cleanText)
                .build());

        ChatMessageDto dto = new ChatMessageDto(
                saved.getId(),
                saved.getMatchId(),
                user.getId(),
                user.getName(),
                user.getRole().name(),
                saved.getText(),
                saved.getCreatedAt()
        );

        // Step 5: Broadcast approved message to match fans over WebSocket
        broadcaster.broadcastChat(matchId, dto);
        return dto;
    }
}
