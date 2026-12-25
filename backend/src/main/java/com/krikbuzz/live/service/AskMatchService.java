package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.ai.AskMatchResponse;

public interface AskMatchService {
    AskMatchResponse ask(String matchId, String question);
}
