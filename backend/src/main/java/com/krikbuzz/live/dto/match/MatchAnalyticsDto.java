package com.krikbuzz.live.dto.match;

import java.util.List;

public record MatchAnalyticsDto(
        String matchId,
        String trackingSource,
        PlayerOfMatchDto playerOfTheMatch,
        WinProbabilityDto winProbability,
        List<OverPointDto> inningsOneOvers,
        List<OverPointDto> inningsTwoOvers,
        List<BallProgressDto> inningsOneProgress,
        List<BallProgressDto> inningsTwoProgress,
        OverSummaryHighlightDto highestOver,
        OverSummaryHighlightDto lowestOver,
        List<PhaseStatDto> phaseStats,
        double averageRunRate,
        int totalBoundaries,
        int totalSixes,
        int totalExtras,
        List<WicketEventDto> wicketTimeline,
        PredictionDistributionDto upcomingPredictionDistribution,
        List<ShotPointDto> shotPoints,
        List<LineLengthStatDto> pitchAnalysis,
        List<FieldZoneStatDto> fieldZones
) {
    public record PlayerOfMatchDto(
            String name,
            String summary,
            int impactScore
    ) {
    }

    public record WinProbabilityDto(
            String teamA,
            String teamB,
            double teamAPercent,
            double teamBPercent,
            String basis
    ) {
    }

    public record OverPointDto(
            int overNumber,
            int runs,
            int cumulativeRuns,
            int wickets,
            double runRate
    ) {
    }

    public record BallProgressDto(
            long seq,
            String overBall,
            int cumulativeRuns,
            int runsOnBall,
            boolean isWicket,
            String batsman
    ) {
    }

    public record OverSummaryHighlightDto(
            int innings,
            int overNumber,
            int runs,
            int wickets
    ) {
    }

    public record PhaseStatDto(
            String phase,
            String oversRange,
            int runs,
            int wickets,
            double runRate
    ) {
    }

    public record WicketEventDto(
            long seq,
            int innings,
            String overBall,
            String batsman,
            String bowler,
            String dismissalType,
            int scoreAtFall
    ) {
    }

    public record PredictionDistributionDto(
            int innings,
            int over,
            int totalVotes,
            int countLow,
            int countMedium,
            int countHigh,
            double percentLow,
            double percentMedium,
            double percentHigh
    ) {
    }

    public record ShotPointDto(
            long seq,
            int innings,
            int runs,
            boolean isWicket,
            String batsman,
            String bowler,
            String overBall,
            Double pitchX,
            Double pitchY,
            Double wagonAngle,
            Double wagonDistance,
            String zone
    ) {
    }

    public record LineLengthStatDto(
            String length,
            int balls,
            int runs,
            int wickets,
            int boundaries
    ) {
    }

    public record FieldZoneStatDto(
            String zone,
            int shots,
            int runs,
            int fours,
            int sixes
    ) {
    }
}
