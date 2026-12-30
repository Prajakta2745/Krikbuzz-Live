package com.krikbuzz.live.service.impl;

import com.krikbuzz.live.dto.prediction.LeaderboardEntryDto;
import com.krikbuzz.live.dto.prediction.LeaderboardResponse;
import com.krikbuzz.live.entity.Prediction;
import com.krikbuzz.live.repository.PredictionRepository;
import com.krikbuzz.live.service.LeaderboardService;
import com.krikbuzz.live.service.MatchService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
@RequiredArgsConstructor
public class LeaderboardServiceImpl implements LeaderboardService {

    private final MatchService matchService;
    private final PredictionRepository predictionRepository;

    @Override
    @Transactional(readOnly = true)
    public LeaderboardResponse getLeaderboard(String matchId) {
        matchService.getMatchOrThrow(matchId);
        List<Prediction> predictions = predictionRepository.findAllByMatchIdWithUser(matchId);
        return new LeaderboardResponse(matchId, rankPredictions(predictions));
    }

    @Override
    @Transactional(readOnly = true)
    public LeaderboardResponse getOverallLeaderboard() {
        List<Prediction> predictions = predictionRepository.findAllWithUser();
        return new LeaderboardResponse("overall", rankPredictions(predictions));
    }

    private List<LeaderboardEntryDto> rankPredictions(List<Prediction> predictions) {
        Map<String, MutableStats> byUser = new LinkedHashMap<>();
        for (Prediction p : predictions) {
            MutableStats stats = byUser.computeIfAbsent(
                    p.getUserId(),
                    id -> new MutableStats(id, p.getUser() != null ? p.getUser().getName() : "Fan")
            );
            stats.totalPredictions++;
            if (p.getPoints() != null) {
                stats.scoredPredictions++;
                stats.totalPoints += p.getPoints();
                if (p.getPoints() == 10) {
                    stats.exactHits++;
                } else if (p.getPoints() == 3) {
                    stats.adjacentHits++;
                } else {
                    stats.missedPredictions++;
                }
            }
        }

        List<MutableStats> sorted = byUser.values().stream()
                .peek(s -> s.accuracy = s.scoredPredictions > 0
                        ? BigDecimal.valueOf((s.exactHits * 100.0) / s.scoredPredictions)
                            .setScale(1, RoundingMode.HALF_UP)
                            .doubleValue()
                        : 0.0)
                .sorted(Comparator
                        .comparingInt((MutableStats s) -> s.totalPoints).reversed()
                        .thenComparing(Comparator.comparingInt((MutableStats s) -> s.exactHits).reversed())
                        .thenComparing(Comparator.comparingDouble((MutableStats s) -> s.accuracy).reversed())
                        .thenComparing(s -> s.userName, Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .toList();

        List<LeaderboardEntryDto> entries = new ArrayList<>();
        int rank = 1;
        for (MutableStats s : sorted) {
            entries.add(new LeaderboardEntryDto(
                    rank++,
                    s.userId,
                    s.userName,
                    s.totalPoints,
                    s.totalPredictions,
                    s.exactHits,
                    s.adjacentHits,
                    s.missedPredictions,
                    s.accuracy
            ));
        }
        return entries;
    }

    private static class MutableStats {
        final String userId;
        final String userName;
        int totalPoints = 0;
        int totalPredictions = 0;
        int scoredPredictions = 0;
        int exactHits = 0;
        int adjacentHits = 0;
        int missedPredictions = 0;
        double accuracy = 0.0;

        MutableStats(String userId, String userName) {
            this.userId = userId;
            this.userName = userName;
        }
    }
}
