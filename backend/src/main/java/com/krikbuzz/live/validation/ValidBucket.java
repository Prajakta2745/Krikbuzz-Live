package com.krikbuzz.live.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.*;

@Documented
@Constraint(validatedBy = BucketValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidBucket {
    String message() default "Bucket must be one of: 0-5, 6-10, 11+";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}
