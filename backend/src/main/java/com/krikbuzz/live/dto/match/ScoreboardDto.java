package com.krikbuzz.live.dto.match;

public record ScoreboardDto(
        String matchId,
        String title,
        String teamA,
        String teamB,
        String battingTeam,
        String bowlingTeam,
        String status,
        int currentInnings,
        int currentScore,
        int wickets,
        int legalBalls,
        String overs,
        double runRate,
        Integer target,
        Integer firstInningsScore,
        Integer runsNeeded,
        Integer ballsRemaining,
        Double requiredRunRate,
        int maxOvers,
        int upcomingOver,
        long latestSeq,
        String currentStriker,
        String currentNonStriker,
        String currentBowler,
        String seriesName,
        String venue,
        String resultText,
        String lastCommentary
) {
}
