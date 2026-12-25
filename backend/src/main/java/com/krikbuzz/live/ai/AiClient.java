package com.krikbuzz.live.ai;

public interface AiClient {
    boolean isConfigured();
    String providerName();
    String complete(String systemPrompt, String userPrompt);
}
