package com.krikbuzz.live.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class CricketMath {

    private CricketMath() {
    }

    /**
     * Format legal balls into cricket overs notation (e.g., 110 legal balls -> "18.2").
     */
    public static String formatOvers(int legalBalls) {
        int safeBalls = Math.max(0, legalBalls);
        int completedOvers = safeBalls / 6;
        int ballsInCurrentOver = safeBalls % 6;
        return completedOvers + "." + ballsInCurrentOver;
    }

    /**
     * Calculate run rate using legal balls only.
     */
    public static double calculateRunRate(int score, int legalBalls) {
        if (legalBalls <= 0) {
            return 0.0;
        }
        double overs = legalBalls / 6.0;
        return BigDecimal.valueOf(score / overs)
                .setScale(2, RoundingMode.HALF_UP)
                .doubleValue();
    }

    /**
     * Required run rate for chasing team in second innings.
     */
    public static Double calculateRequiredRunRate(Integer target, int score, int legalBalls, int maxOvers) {
        if (target == null) {
            return null;
        }
        int runsNeeded = Math.max(0, target - score);
        int remainingBalls = Math.max(0, maxOvers * 6 - legalBalls);
        if (runsNeeded == 0) {
            return 0.0;
        }
        if (remainingBalls == 0) {
            return null;
        }
        double remainingOvers = remainingBalls / 6.0;
        return BigDecimal.valueOf(runsNeeded / remainingOvers)
                .setScale(2, RoundingMode.HALF_UP)
                .doubleValue();
    }

    /**
     * Determine 1-based over number for the NEXT delivery based on legal balls already bowled.
     */
    public static int nextDeliveryOver(int legalBallsBefore) {
        return (Math.max(0, legalBallsBefore) / 6) + 1;
    }

    /**
     * Determine 1-based ball number inside the current over for the NEXT delivery.
     */
    public static int nextDeliveryBall(int legalBallsBefore) {
        return (Math.max(0, legalBallsBefore) % 6) + 1;
    }

    /**
     * Upcoming predictable over number.
     * - 0 legal balls -> over 1
     * - 1..5 legal balls -> over 2 (over 1 has started)
     * - 6 legal balls -> over 2 (over 1 finished, over 2 hasn't started)
     */
    public static int upcomingPredictableOver(int legalBalls, boolean currentOverHasAnyDelivery) {
        int completedOvers = Math.max(0, legalBalls) / 6;
        int baseOver = completedOvers + 1;
        if ((legalBalls % 6) > 0 || currentOverHasAnyDelivery) {
            return baseOver + 1;
        }
        return baseOver;
    }
}
