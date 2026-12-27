package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.prediction.PredictionRequest;
import com.krikbuzz.live.dto.prediction.PredictionResponse;

import java.util.List;

public interface PredictionService {
    PredictionResponse submitPrediction(String matchId, String userId, PredictionRequest request);
    List<PredictionResponse> getUserPredictions(String matchId, String userId);
    List<PredictionResponse> getAllUserPredictions(String userId);
    int scoreOver(String matchId, int innings, int over);
}
