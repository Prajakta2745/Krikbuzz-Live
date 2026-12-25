package com.krikbuzz.live.dto.match;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record WsBallEvent(
        String type,
        long seq,
        int innings,
        int over,
        int ball,
        String batsman,
        String bowler,
        int runs,
        int extras,
        String extraType,
        @JsonProperty("isLegal") boolean isLegal,
        @JsonProperty("isWicket") boolean isWicket,
        String dismissalType,
        String commentary,
        ScoreboardDto scoreboard,
        Instant createdAt
) {
    public static WsBallEvent from(BallDto dto, ScoreboardDto scoreboard) {
        return new WsBallEvent(
                "ball",
                dto.seq(),
                dto.innings(),
                dto.over(),
                dto.ball(),
                dto.batsman(),
                dto.bowler(),
                dto.runs(),
                dto.extras(),
                dto.extraType(),
                dto.isLegal(),
                dto.isWicket(),
                dto.dismissalType(),
                dto.commentary(),
                scoreboard,
                dto.createdAt()
        );
    }
}
