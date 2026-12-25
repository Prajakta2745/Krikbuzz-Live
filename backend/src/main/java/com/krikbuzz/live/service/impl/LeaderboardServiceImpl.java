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

        Map<String, MutableStats> byUser = new LinkedHashMap<>();
        for (Prediction p : predictions) {
            MutableStats stats = byUser.computeIfAbsent(
                    p.getUserId(),
                    id -> new MutableStats(id, p.getUser() != null ? p.getUser().getName() : "Fan")
            );
            stats.totalPredictions++;
            if (p.getPoints() != null) {
                stats.totalPoints += p.getPoints();
                if (p.getPoints() == 10) {
                    stats.exactHits++;
                } else if (p.getPoints() == 3) {
                    stats.adjacentHits++;
                }
            }
        }

        List<MutableStats> sorted = byUser.values().stream()
                .sorted(Comparator
                        .comparingInt((MutableStats s) -> s.totalPoints).reversed()
                        .thenComparingInt((MutableStats s) -> s.exactHits).reversed()
                        .thenComparing(s -> s.userName, String.CASE_INSENSITIVE_ORDER))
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
                    s.adjacentHits
            ));
        }
        return new LeaderboardResponse(matchId, entries);
    }

    private static class MutableStats {
        final String userId;
        final String userName;
        int totalPoints = 0;
        int totalPredictions = 0;
        int exactHits = 0;
        int adjacentHits = 0;

        MutableStats(String userId, String userName) {
            this.userId = userId;
            this.userName = userName;
        }
    }
}
