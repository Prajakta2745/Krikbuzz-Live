package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.chat.ChatListResponse;
import com.krikbuzz.live.dto.chat.ChatMessageDto;
import com.krikbuzz.live.dto.chat.ChatRequest;

public interface ChatService {
    ChatListResponse getRecentMessages(String matchId);
    ChatMessageDto postMessage(String matchId, String userId, ChatRequest request);
}
