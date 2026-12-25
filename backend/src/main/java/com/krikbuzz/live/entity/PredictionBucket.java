package com.krikbuzz.live.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

import java.util.Arrays;

public enum PredictionBucket {
    LOW("0-5", 0),
    MEDIUM("6-10", 1),
    HIGH("11+", 2);

    private final String label;
    private final int index;

    PredictionBucket(String label, int index) {
        this.label = label;
        this.index = index;
    }

    @JsonValue
    public String getLabel() {
        return label;
    }

    public int getIndex() {
        return index;
    }

    @JsonCreator
    public static PredictionBucket fromLabel(String value) {
        if (value == null) {
            return null;
        }
        return Arrays.stream(values())
                .filter(b -> b.label.equals(value.trim()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Invalid prediction bucket: " + value));
    }

    public static PredictionBucket fromRuns(int totalRuns) {
        if (totalRuns <= 5) {
            return LOW;
        } else if (totalRuns <= 10) {
            return MEDIUM;
        }
        return HIGH;
    }

    public static int calculatePoints(String predictedLabel, int actualRuns) {
        PredictionBucket predicted = fromLabel(predictedLabel);
        PredictionBucket actual = fromRuns(actualRuns);
        int diff = Math.abs(predicted.index - actual.index);
        if (diff == 0) {
            return 10;
        }
        if (diff == 1) {
            return 3;
        }
        return 0;
    }
}
