package com.krikbuzz.live.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.util.Set;

public class BucketValidator implements ConstraintValidator<ValidBucket, String> {

    private static final Set<String> ALLOWED = Set.of("0-5", "6-10", "11+");

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        return value != null && ALLOWED.contains(value.trim());
    }
}
