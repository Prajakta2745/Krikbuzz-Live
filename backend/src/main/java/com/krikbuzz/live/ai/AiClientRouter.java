package com.krikbuzz.live.ai;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;

@Slf4j
@Component
public class AiClientRouter {

    private final AiClient activeClient;
    private final AtomicLong totalCalls = new AtomicLong(0);
    private final AtomicLong totalErrors = new AtomicLong(0);
    private final AtomicReference<String> lastError = new AtomicReference<>("");

    public AiClientRouter(
            GeminiAiClient geminiAiClient,
            GroqAiClient groqAiClient,
            OpenRouterAiClient openRouterAiClient,
            FallbackAiClient fallbackAiClient,
            @Value("${app.ai.provider:gemini}") String preferredProvider
    ) {
        String pref = preferredProvider == null ? "gemini" : preferredProvider.trim().toLowerCase();
        if ("openrouter".equals(pref) && openRouterAiClient.isConfigured()) {
            this.activeClient = openRouterAiClient;
        } else if ("groq".equals(pref) && groqAiClient.isConfigured()) {
            this.activeClient = groqAiClient;
        } else if ("gemini".equals(pref) && geminiAiClient.isConfigured()) {
            this.activeClient = geminiAiClient;
        } else if (geminiAiClient.isConfigured()) {
            this.activeClient = geminiAiClient;
        } else if (groqAiClient.isConfigured()) {
            this.activeClient = groqAiClient;
        } else if (openRouterAiClient.isConfigured()) {
            this.activeClient = openRouterAiClient;
        } else {
            this.activeClient = fallbackAiClient;
        }
        log.info("AI Provider initialized: {} (externalEnabled={})", this.activeClient.providerName(), this.activeClient.isConfigured());
    }

    public boolean isExternalAiEnabled() {
        return activeClient.isConfigured();
    }

    public String activeProvider() {
        return activeClient.providerName();
    }

    /**
     * Completes prompt with safe retry (2 attempts max) for transient upstream AI errors.
     */
    public String complete(String systemPrompt, String userPrompt) {
        totalCalls.incrementAndGet();
        RuntimeException last = null;
        for (int attempt = 1; attempt <= 2; attempt++) {
            try {
                return activeClient.complete(systemPrompt, userPrompt);
            } catch (RuntimeException ex) {
                last = ex;
                log.debug("AI provider {} attempt {} failed: {}", activeClient.providerName(), attempt, ex.getMessage());
                if (attempt < 2) {
                    try {
                        Thread.sleep(250L);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                }
            }
        }
        totalErrors.incrementAndGet();
        if (last != null) {
            lastError.set(last.getMessage());
            throw last;
        }
        throw new RuntimeException("AI completion failed");
    }

    public long getTotalCalls() {
        return totalCalls.get();
    }

    public long getTotalErrors() {
        return totalErrors.get();
    }

    public String getLastError() {
        return lastError.get();
    }
}
