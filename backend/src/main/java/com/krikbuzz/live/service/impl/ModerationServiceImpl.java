package com.krikbuzz.live.service.impl;

import com.krikbuzz.live.ai.AiClientRouter;
import com.krikbuzz.live.dto.ai.ModerationResult;
import com.krikbuzz.live.service.ModerationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class ModerationServiceImpl implements ModerationService {

    private final AiClientRouter aiClientRouter;

    private static final List<Pattern> BLOCKED_PATTERNS = List.of(
            Pattern.compile("\\b(fuck|fucking|shit|bitch|asshole|bastard|idiot|moron|loser|scam|kill yourself|kys|die|hate|racist|slur|abuse|abusive|stupid|trash|garbage human|dick|pussy|cunt|retard|whore|slut|motherfucker|mf|mc|bc|chutiya|madarchod|bhenchod)\\b", Pattern.CASE_INSENSITIVE),
            Pattern.compile("(https?://|www\\.)\\S+", Pattern.CASE_INSENSITIVE)
    );

    @Override
    public ModerationResult moderateMessage(String text) {
        if (text == null || text.isBlank()) {
            return ModerationResult.reject("Message cannot be empty");
        }

        // Fast deterministic pre-filter catches obvious abuse and spam links instantaneously
        for (Pattern pattern : BLOCKED_PATTERNS) {
            if (pattern.matcher(text).find()) {
                return ModerationResult.reject("Your message violates community guidelines and was blocked by AI moderation.");
            }
        }

        // Optional LLM contextual moderation when external AI key is configured
        if (aiClientRouter.isExternalAiEnabled()) {
            try {
                String systemPrompt = """
                        You are a strict live cricket fan-chat moderator.
                        Respond with EXACTLY one word:
                        ALLOW — if the message is respectful sports banter or cricket excitement.
                        REJECT — if it contains harassment, profanity, hate speech, threats, or spam.
                        """;
                String verdict = aiClientRouter.complete(systemPrompt, "Message: " + text).trim().toUpperCase();
                if (verdict.startsWith("REJECT")) {
                    return ModerationResult.reject("Your message was flagged as inappropriate by AI moderation.");
                }
            } catch (Exception ex) {
                log.warn("External AI moderation unavailable, using pre-filter result: {}", ex.getMessage());
            }
        }

        return ModerationResult.ok();
    }
}
