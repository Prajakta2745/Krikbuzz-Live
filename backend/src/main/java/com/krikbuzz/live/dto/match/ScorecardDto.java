package com.krikbuzz.live.dto.match;

import java.util.List;

public record ScorecardDto(
        String matchId,
        int currentInnings,
        List<InningsScorecardDto> innings
) {
    public record InningsScorecardDto(
            int innings,
            String battingTeam,
            String bowlingTeam,
            int score,
            int wickets,
            int legalBalls,
            String overs,
            double runRate,
            int extrasTotal,
            int wides,
            int noBalls,
            int byes,
            int legByes,
            List<BatterLineDto> batting,
            List<BowlerLineDto> bowling,
            PartnershipDto currentPartnership,
            List<FallOfWicketDto> fallOfWickets,
            List<OverSummaryDto> previousOvers
    ) {
    }

    public record BatterLineDto(
            String name,
            int runs,
            int balls,
            int fours,
            int sixes,
            double strikeRate,
            boolean out,
            String dismissal,
            boolean onStrike
    ) {
    }

    public record BowlerLineDto(
            String name,
            String overs,
            int maidens,
            int runsConceded,
            int wickets,
            double economy
    ) {
    }

    public record PartnershipDto(
            String batterOne,
            String batterTwo,
            int runs,
            int balls
    ) {
    }

    public record FallOfWicketDto(
            int wicketNumber,
            String batsman,
            int scoreAtFall,
            String overBall
    ) {
    }

    public record OverSummaryDto(
            int overNumber,
            String bowler,
            int runs,
            int wickets,
            List<String> balls
    ) {
    }
}
