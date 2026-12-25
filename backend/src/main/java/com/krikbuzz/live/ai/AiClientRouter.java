package com.krikbuzz.live.ai;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class AiClientRouter {

    private final AiClient activeClient;

    public AiClientRouter(
            GeminiAiClient geminiAiClient,
            GroqAiClient groqAiClient,
            FallbackAiClient fallbackAiClient,
            @Value("${app.ai.provider:gemini}") String preferredProvider
    ) {
        String pref = preferredProvider == null ? "gemini" : preferredProvider.trim().toLowerCase();
        if ("groq".equals(pref) && groqAiClient.isConfigured()) {
            this.activeClient = groqAiClient;
        } else if ("gemini".equals(pref) && geminiAiClient.isConfigured()) {
            this.activeClient = geminiAiClient;
        } else if (geminiAiClient.isConfigured()) {
            this.activeClient = geminiAiClient;
        } else if (groqAiClient.isConfigured()) {
            this.activeClient = groqAiClient;
        } else {
            this.activeClient = fallbackAiClient;
        }
    }

    public boolean isExternalAiEnabled() {
        return activeClient.isConfigured();
    }

    public String activeProvider() {
        return activeClient.providerName();
    }

    public String complete(String systemPrompt, String userPrompt) {
        return activeClient.complete(systemPrompt, userPrompt);
    }
}
