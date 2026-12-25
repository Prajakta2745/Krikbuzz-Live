package com.krikbuzz.live.ai;

import org.springframework.stereotype.Component;

@Component
public class FallbackAiClient implements AiClient {

    @Override
    public boolean isConfigured() {
        return false;
    }

    @Override
    public String providerName() {
        return "fallback";
    }

    @Override
    public String complete(String systemPrompt, String userPrompt) {
        return "";
    }
}
