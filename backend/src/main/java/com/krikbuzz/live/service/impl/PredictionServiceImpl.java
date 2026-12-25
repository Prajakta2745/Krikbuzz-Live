package com.krikbuzz.live.service.impl;

import com.krikbuzz.live.dto.prediction.PredictionRequest;
import com.krikbuzz.live.dto.prediction.PredictionResponse;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.entity.Prediction;
import com.krikbuzz.live.entity.PredictionBucket;
import com.krikbuzz.live.exception.BadRequestException;
import com.krikbuzz.live.exception.ConflictException;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.repository.PredictionRepository;
import com.krikbuzz.live.service.MatchService;
import com.krikbuzz.live.service.PredictionService;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PredictionServiceImpl implements PredictionService {

    private final MatchService matchService;
    private final BallRepository ballRepository;
    private final PredictionRepository predictionRepository;

    @Override
    @Transactional
    public PredictionResponse submitPrediction(String matchId, String userId, PredictionRequest request) {
        Match match = matchService.getMatchOrThrow(matchId);

        if (request.over() > match.getMaxOvers()) {
            throw new BadRequestException("Over cannot exceed match limit of " + match.getMaxOvers());
        }

        // Lock rule: once an innings is past or ANY ball of that over has been bowled, it is locked.
        if (request.innings() < match.getCurrentInnings()) {
            throw new BadRequestException("Predictions for innings " + request.innings() + " are closed");
        }
        if (request.innings() == match.getCurrentInnings()) {
            int completedOvers = match.getLegalBalls() / 6;
            if (request.over() <= completedOvers) {
                throw new BadRequestException("Over " + request.over() + " has already been completed");
            }
            if (ballRepository.existsByMatchIdAndInningsAndOver(matchId, request.innings(), request.over())) {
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
                .build();

        try {
            Prediction saved = predictionRepository.saveAndFlush(prediction);
            return toResponse(saved);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("Duplicate prediction detected for this over");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<PredictionResponse> getUserPredictions(String matchId, String userId) {
        matchService.getMatchOrThrow(matchId);
        return predictionRepository.findByMatchIdAndUserIdOrderByInningsDescOverDesc(matchId, userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public int scoreOver(String matchId, int innings, int over) {
        List<Prediction> pending = predictionRepository.findByMatchIdAndInningsAndOver(matchId, innings, over);
        if (pending.isEmpty()) {
            return 0;
        }
        int totalRunsInOver = ballRepository.sumTotalRunsInOver(matchId, innings, over);
        int scoredCount = 0;
        for (Prediction p : pending) {
            if (p.getPoints() == null) {
                p.setPoints(PredictionBucket.calculatePoints(p.getBucket(), totalRunsInOver));
                scoredCount++;
            }
        }
        predictionRepository.saveAll(pending);
        return scoredCount;
    }

    private PredictionResponse toResponse(Prediction p) {
        String status = p.getPoints() == null
                ? "PENDING"
                : (p.getPoints() == 10 ? "EXACT" : (p.getPoints() == 3 ? "ADJACENT" : "MISS"));
        return new PredictionResponse(
                p.getId(),
                p.getUserId(),
                p.getMatchId(),
                p.getInnings(),
                p.getOver(),
                p.getBucket(),
                p.getPoints(),
                status,
                p.getCreatedAt()
        );
    }
}
