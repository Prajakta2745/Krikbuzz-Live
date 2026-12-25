package com.krikbuzz.live.dto.chat;

import java.util.List;

public record ChatListResponse(List<ChatMessageDto> messages) {
}
