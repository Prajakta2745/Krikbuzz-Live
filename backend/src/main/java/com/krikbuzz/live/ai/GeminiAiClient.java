package com.krikbuzz.live.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Calls the Google Gemini Interactions REST API (v1beta/interactions) with x-goog-api-key.
 * Uses configurable model (default: gemini-3.8-flash).
 */
@Slf4j
@Component
public class GeminiAiClient implements AiClient {

    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;
    private final String baseUrl;
    private final HttpClient httpClient;
    private final Duration timeout;

    public GeminiAiClient(
            ObjectMapper objectMapper,
            @Value("${app.ai.gemini.api-key:}") String apiKey,
            @Value("${app.ai.gemini.model:gemini-3.8-flash}") String model,
            @Value("${app.ai.gemini.base-url:https://generativelanguage.googleapis.com}") String baseUrl,
            @Value("${app.ai.timeout-ms:6000}") long timeoutMs
    ) {
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        this.timeout = Duration.ofMillis(timeoutMs);
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(this.timeout)
                .build();
    }

    @Override
    public boolean isConfigured() {
        return StringUtils.hasText(apiKey);
    }

    @Override
    public String providerName() {
        return "gemini";
    }

    @Override
    public String complete(String systemPrompt, String userPrompt) {
        if (!isConfigured()) {
            throw new IllegalStateException("Gemini API key not configured");
        }
        try {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("model", model);
            body.put("system_instruction", systemPrompt);
            body.put("input", userPrompt);

            String json = objectMapper.writeValueAsString(body);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + "/v1beta/interactions"))
                    .timeout(timeout)
                    .header("Content-Type", "application/json")
                    .header("x-goog-api-key", apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new RuntimeException("Gemini API HTTP " + response.statusCode() + ": " + truncate(response.body()));
            }

            JsonNode root = objectMapper.readTree(response.body());
            return extractText(root);
        } catch (Exception ex) {
            throw new RuntimeException("Gemini call failed: " + ex.getMessage(), ex);
        }
    }

    private String extractText(JsonNode root) {
        if (root.hasNonNull("output_text")) {
            return root.get("output_text").asText();
        }
        // Check v1beta outputs array
        if (root.has("outputs") && root.get("outputs").isArray()) {
            StringBuilder sb = new StringBuilder();
            for (JsonNode item : root.get("outputs")) {
                if (item.hasNonNull("text")) {
                    if (!sb.isEmpty()) sb.append(' ');
                    sb.append(item.get("text").asText());
                }
            }
            if (!sb.isEmpty()) return sb.toString();
        }
        // Check v1 steps[].content[]
        if (root.has("steps") && root.get("steps").isArray()) {
            StringBuilder sb = new StringBuilder();
            for (JsonNode step : root.get("steps")) {
                JsonNode content = step.get("content");
                if (content != null && content.isArray()) {
                    for (JsonNode part : content) {
                        if (part.hasNonNull("text")) {
                            if (!sb.isEmpty()) sb.append(' ');
                            sb.append(part.get("text").asText());
                        }
                    }
                } else if (step.hasNonNull("text")) {
                    if (!sb.isEmpty()) sb.append(' ');
                    sb.append(step.get("text").asText());
                }
            }
            if (!sb.isEmpty()) return sb.toString();
        }
        throw new RuntimeException("Could not extract text from Gemini response");
    }

    private String truncate(String s) {
        if (s == null) return "";
        return s.length() > 240 ? s.substring(0, 240) + "..." : s;
    }
}
