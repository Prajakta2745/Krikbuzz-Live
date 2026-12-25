package com.krikbuzz.live.exception;

import org.springframework.http.HttpStatus;

public class ModerationRejectedException extends ApiException {
    public ModerationRejectedException(String message) {
        super(HttpStatus.UNPROCESSABLE_ENTITY, "MODERATION_REJECTED", message);
    }
}
