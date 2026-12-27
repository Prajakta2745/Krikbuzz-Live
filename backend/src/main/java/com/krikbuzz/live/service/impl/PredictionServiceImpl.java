package com.krikbuzz.live.service.impl;

import com.krikbuzz.live.dto.prediction.PredictionRequest;
import com.krikbuzz.live.dto.prediction.PredictionResponse;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.entity.Prediction;
import com.krikbuzz.live.entity.PredictionBucket;
import com.krikbuzz.live.entity.PredictionPointTransaction;
import com.krikbuzz.live.exception.BadRequestException;
import com.krikbuzz.live.exception.ConflictException;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.repository.PredictionPointTransactionRepository;
import com.krikbuzz.live.repository.PredictionRepository;
import com.krikbuzz.live.service.MatchService;
import com.krikbuzz.live.service.PredictionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class PredictionServiceImpl implements PredictionService {

    public static final String MSG_CORRECT = "🎉 Excellent prediction! You earned 10 points.";
    public static final String MSG_ADJACENT = "👏 Close prediction! You earned 3 points.";
    public static final String MSG_MISSED = "Oops! Missed this one. Better luck on the next over!";

    private final MatchService matchService;
    private final BallRepository ballRepository;
    private final PredictionRepository predictionRepository;
    private final PredictionPointTransactionRepository pointTransactionRepository;

    @Override
    @Transactional
    public PredictionResponse submitPrediction(String matchId, String userId, PredictionRequest request) {
        Match match = matchService.getMatchOrThrow(matchId);

        if (request.over() > match.getMaxOvers()) {
            throw new BadRequestException("Over cannot exceed match limit of " + match.getMaxOvers());
        }

        if (request.innings() < match.getCurrentInnings()) {
            throw new BadRequestException("Predictions for innings " + request.innings() + " are closed");
        }
        if (request.innings() == match.getCurrentInnings()) {
            int completedOvers = match.getLegalBalls() / 6;
            int activeOver = completedOvers + 1;
            if (request.over() <= completedOvers) {
                throw new BadRequestException("Over " + request.over() + " has already been completed");
            }
            boolean activeOverStarted = (match.getLegalBalls() % 6 > 0) || ballRepository
                    .findTopByMatchIdAndUndoneFalseOrderBySeqDesc(matchId)
                    .map(b -> b.getInnings() == request.innings() && b.getOver() == activeOver)
                    .orElse(false);
            if (request.over() == activeOver && activeOverStarted) {
                throw new BadRequestException("Predictions for over " + request.over() + " are locked because the over has started");
            }
        }

        if (predictionRepository.existsByUserIdAndMatchIdAndInningsAndOver(
                userId, matchId, request.innings(), request.over()
        )) {
            throw new ConflictException("You have already submitted a prediction for innings "
                    + request.innings() + " over " + request.over());
        }

        Prediction prediction = Prediction.builder()
                .userId(userId)
                .matchId(matchId)
                .innings(request.innings())
                .over(request.over())
                .bucket(request.bucket().trim())
                .points(null)
                .actualRuns(null)
                .resultStatus("PENDING")
                .resultMessage(null)
                .build();

        try {
            Prediction saved = predictionRepository.saveAndFlush(prediction);
            return toResponse(saved, match.getTitle());
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("Duplicate prediction detected for this over");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<PredictionResponse> getUserPredictions(String matchId, String userId) {
        Match match = matchService.getMatchOrThrow(matchId);
        return predictionRepository.findByMatchIdAndUserIdOrderByInningsDescOverDesc(matchId, userId)
                .stream()
                .map(p -> toResponse(p, match.getTitle()))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PredictionResponse> getAllUserPredictions(String userId) {
        return predictionRepository.findAllByUserIdWithMatch(userId)
                .stream()
                .map(p -> toResponse(p, p.getMatch() != null ? p.getMatch().getTitle() : p.getMatchId()))
                .toList();
    }

    @Override
    @Transactional
    public int scoreOver(String matchId, int innings, int over) {
        List<Prediction> pending = predictionRepository.findByMatchIdAndInningsAndOver(matchId, innings, over);
        if (pending.isEmpty()) {
            return 0;
        }
        int totalRunsInOver = computeCurrentCycleOverRuns(matchId, innings, over);
        Instant now = Instant.now();
        int scoredCount = 0;

        for (Prediction p : pending) {
            // Strict idempotency: skip if already scored OR point transaction already recorded
            if (p.getPoints() != null || pointTransactionRepository.existsByPredictionId(p.getId())) {
                continue;
            }
            int awarded = PredictionBucket.calculatePoints(p.getBucket(), totalRunsInOver);
            String status = awarded == 10 ? "CORRECT" : (awarded == 3 ? "ADJACENT" : "MISSED");
            String message = awarded == 10 ? MSG_CORRECT : (awarded == 3 ? MSG_ADJACENT : MSG_MISSED);

            try {
                pointTransactionRepository.saveAndFlush(PredictionPointTransaction.builder()
                        .predictionId(p.getId())
                        .userId(p.getUserId())
                        .matchId(p.getMatchId())
                        .innings(innings)
                        .over(over)
                        .pointsAwarded(awarded)
                        .outcome(status)
                        .build());
            } catch (DataIntegrityViolationException dup) {
                log.debug("Duplicate point award prevented for predictionId={}", p.getId());
                continue;
            }

            p.setPoints(awarded);
            p.setActualRuns(totalRunsInOver);
            p.setResultStatus(status);
            p.setResultMessage(message);
            p.setScoredAt(now);
            predictionRepository.save(p);
            scoredCount++;
        }
        return scoredCount;
    }

    /**
     * Sum runs only for the most recent contiguous sequence of deliveries in (innings, over).
     * Prevents prior demo-match rollover cycles from inflating over totals.
     */
    private int computeCurrentCycleOverRuns(String matchId, int innings, int over) {
        List<Ball> allForOver = ballRepository.findByMatchIdAndInningsAndOverOrderBySeqAsc(matchId, innings, over)
                .stream()
                .filter(b -> !b.isUndone())
                .toList();
        if (allForOver.isEmpty()) {
            return 0;
        }
        int sum = 0;
        long prevSeq = allForOver.get(allForOver.size() - 1).getSeq();
        for (int i = allForOver.size() - 1; i >= 0; i--) {
            Ball b = allForOver.get(i);
            // A gap > 15 sequences indicates a previous demo-match rollover cycle;
            // smaller gaps (e.g., 1-2 undone balls) still belong to this over.
            if (prevSeq - b.getSeq() > 15) {
                break;
            }
            sum += b.getRuns() + b.getExtras();
            prevSeq = b.getSeq();
        }
        return sum;
    }

    private PredictionResponse toResponse(Prediction p, String matchTitle) {
        String status = p.getResultStatus();
        if (status == null || status.isBlank()) {
            status = p.getPoints() == null
                    ? "PENDING"
                    : (p.getPoints() == 10 ? "CORRECT" : (p.getPoints() == 3 ? "ADJACENT" : "MISSED"));
        }
        String message = p.getResultMessage();
        if (message == null && p.getPoints() != null) {
            message = p.getPoints() == 10 ? MSG_CORRECT : (p.getPoints() == 3 ? MSG_ADJACENT : MSG_MISSED);
        }
        return new PredictionResponse(
                p.getId(),
                p.getUserId(),
                p.getMatchId(),
                matchTitle,
                p.getInnings(),
                p.getOver(),
                p.getBucket(),
                p.getActualRuns(),
                p.getPoints(),
                status,
                message,
                p.getCreatedAt()
        );
    }
}
