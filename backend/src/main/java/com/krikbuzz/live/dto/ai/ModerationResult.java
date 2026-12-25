package com.krikbuzz.live.dto.ai;

public record ModerationResult(
        boolean allowed,
        String reason
) {
    public static ModerationResult ok() {
        return new ModerationResult(true, null);
    }

    public static ModerationResult reject(String reason) {
        return new ModerationResult(false, reason);
    }
}
