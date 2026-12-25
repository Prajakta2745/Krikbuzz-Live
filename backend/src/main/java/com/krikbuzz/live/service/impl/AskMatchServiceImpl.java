package com.krikbuzz.live.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.live.ai.AiClientRouter;
import com.krikbuzz.live.ai.MatchContextBuilder;
import com.krikbuzz.live.dto.ai.AskMatchResponse;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.Match;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.service.AskMatchService;
import com.krikbuzz.live.service.MatchService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class AskMatchServiceImpl implements AskMatchService {

    public static final String UNAVAILABLE_MESSAGE =
            "I'm sorry, I don't have the data for that specific stat right now.";

    private final MatchService matchService;
    private final BallRepository ballRepository;
    private final MatchContextBuilder contextBuilder;
    private final AiClientRouter aiClientRouter;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional(readOnly = true)
    public AskMatchResponse ask(String matchId, String question) {
        Match match = matchService.getMatchOrThrow(matchId);
        List<Ball> balls = ballRepository.findByMatchIdAndInningsOrderBySeqAsc(matchId, match.getCurrentInnings());
        Map<String, Object> context = contextBuilder.buildContext(match, balls);

        if (aiClientRouter.isExternalAiEnabled()) {
            try {
                String contextJson = objectMapper.writeValueAsString(context);
                String systemPrompt = """
                        You are 'Ask the Match', the strictly grounded AI cricket analyst for Krikbuzz Live.
                        Answer ONLY using the exact JSON match context provided below.
                        Do NOT guess, extrapolate, or invent ANY player, stat, score, or event.
                        If the answer cannot be verified directly from the JSON context, respond with EXACTLY:
                        "%s"
                        Keep answers concise (1-2 sentences).
                        """.formatted(UNAVAILABLE_MESSAGE);
                String userPrompt = "MATCH_CONTEXT_JSON:\n" + contextJson + "\n\nQUESTION: " + question;
                String reply = aiClientRouter.complete(systemPrompt, userPrompt);
                if (reply != null && !reply.isBlank()) {
                    return new AskMatchResponse(reply.trim());
                }
            } catch (Exception ex) {
                log.warn("External AI AskMatch failed, using grounded fallback: {}", ex.getMessage());
            }
        }

        // Grounded deterministic fallback derived strictly from PostgreSQL match context
        return new AskMatchResponse(answerFromContext(context, question));
    }

    @SuppressWarnings("unchecked")
    private String answerFromContext(Map<String, Object> ctx, String rawQuestion) {
        String q = rawQuestion == null ? "" : rawQuestion.toLowerCase();

        String battingTeam = String.valueOf(ctx.get("battingTeam"));
        int score = ((Number) ctx.get("score")).intValue();
        int wickets = ((Number) ctx.get("wickets")).intValue();
        String overs = String.valueOf(ctx.get("overs"));
        double runRate = ((Number) ctx.get("runRate")).doubleValue();
        int totalBalls = ((Number) ctx.get("totalDeliveriesRecorded")).intValue();

        if (q.contains("top scorer") || q.contains("highest") || q.contains("most runs") || q.contains("leading")) {
            Map<String, Object> topScorer = (Map<String, Object>) ctx.get("topScorer");
            if (topScorer == null || totalBalls == 0) {
                return UNAVAILABLE_MESSAGE;
            }
            return String.format("%s is the top scorer for %s with %d runs off %d balls.",
                    topScorer.get("name"), battingTeam,
                    ((Number) topScorer.get("runs")).intValue(),
                    ((Number) topScorer.get("balls")).intValue());
        }

        if (q.contains("wicket")) {
            return String.format("%d %s fallen in innings %d (%s are %d/%d after %s overs).",
                    wickets, wickets == 1 ? "wicket has" : "wickets have",
                    ((Number) ctx.get("currentInnings")).intValue(),
                    battingTeam, score, wickets, overs);
        }

        if (q.contains("run rate") || q.contains("crr") || q.contains("rrr")) {
            if (ctx.get("requiredRunRate") != null && q.contains("req")) {
                return String.format("The required run rate is %.2f, while the current run rate is %.2f.",
                        ((Number) ctx.get("requiredRunRate")).doubleValue(), runRate);
            }
            return String.format("The current run rate for %s is %.2f (%d/%d in %s overs).",
                    battingTeam, runRate, score, wickets, overs);
        }

        if (q.contains("who is bowling") || q.contains("current bowler") || q.contains("bowler")) {
            String bowler = (String) ctx.get("currentBowler");
            if (bowler == null || bowler.isBlank()) {
                return UNAVAILABLE_MESSAGE;
            }
            return String.format("%s is currently bowling to %s.", bowler, ctx.getOrDefault("currentBatsman", "the striker"));
        }

        if (q.contains("last over") || q.contains("previous over")) {
            Map<String, Object> lastOver = (Map<String, Object>) ctx.get("lastCompletedOver");
            if (lastOver == null) {
                return UNAVAILABLE_MESSAGE;
            }
            return String.format("%d runs were scored in over %d (with %d wicket(s)).",
                    ((Number) lastOver.get("runs")).intValue(),
                    ((Number) lastOver.get("overNumber")).intValue(),
                    ((Number) lastOver.get("wickets")).intValue());
        }

        if (q.contains("need") || q.contains("target") || q.contains("chase") || q.contains("to win")) {
            Object target = ctx.get("target");
            Object needed = ctx.get("runsNeeded");
            Object remaining = ctx.get("ballsRemaining");
            if (target == null || needed == null) {
                return String.format("%s are batting first in innings 1 (%d/%d in %s overs), so there is no target to chase yet.",
                        battingTeam, score, wickets, overs);
            }
            return String.format("%s need %d runs from %d balls to chase down the target of %d.",
                    battingTeam,
                    ((Number) needed).intValue(),
                    remaining != null ? ((Number) remaining).intValue() : 0,
                    ((Number) target).intValue());
        }

        if (q.contains("score") || q.contains("status") || q.contains("how many runs") || q.contains("match")) {
            return String.format("%s are %d/%d after %s overs (Run Rate: %.2f) in innings %d.",
                    battingTeam, score, wickets, overs, runRate,
                    ((Number) ctx.get("currentInnings")).intValue());
        }

        return UNAVAILABLE_MESSAGE;
    }
}
