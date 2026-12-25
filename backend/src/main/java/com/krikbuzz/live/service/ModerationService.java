package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.ai.ModerationResult;

public interface ModerationService {
    ModerationResult moderateMessage(String text);
}
