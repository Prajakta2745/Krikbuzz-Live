package com.krikbuzz.live.service.impl;

import com.krikbuzz.live.ai.AiClientRouter;
import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.entity.Ball;
import com.krikbuzz.live.entity.ExtraType;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.service.CommentaryService;
import com.krikbuzz.live.websocket.MatchEventBroadcaster;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

@Slf4j
@Service
@RequiredArgsConstructor
public class CommentaryServiceImpl implements CommentaryService {

    private final AiClientRouter aiClientRouter;
    private final BallRepository ballRepository;
    private final MatchEventBroadcaster broadcaster;

    @Override
    public String buildInstantCommentary(Ball ball) {
        if (ball.isWicket()) {
            String dismissal = ball.getDismissalType() != null ? ball.getDismissalType() : "out";
            List<String> lines = List.of(
                    "WICKET! Huge breakthrough — " + ball.getBatsman() + " departs (" + dismissal + ") off " + ball.getBowler() + "!",
                    "Timber! " + ball.getBowler() + " strikes! " + ball.getBatsman() + " has to walk back (" + dismissal + ").",
                    "Electric scenes! " + ball.getBatsman() + " is gone (" + dismissal + ")! Pressure shifts immediately."
            );
            return pick(lines);
        }
        if (ball.getExtraType() == ExtraType.WIDE) {
            return "Wide ball from " + ball.getBowler() + ". Extra run added, delivery to be re-bowled.";
        }
        if (ball.getExtraType() == ExtraType.NO_BALL) {
            return "No-ball! " + ball.getBowler() + " oversteps. "
                    + (ball.getRuns() > 0 ? ball.getRuns() + " runs off the bat too! " : "")
                    + "Free hit opportunity coming up.";
        }
        if (ball.getExtraType() == ExtraType.BYE) {
            return ball.getExtras() + " bye(s) sneaked through past the keeper.";
        }
        if (ball.getExtraType() == ExtraType.LEG_BYE) {
            return ball.getExtras() + " leg bye(s) deflected off the pad.";
        }
        return switch (ball.getRuns()) {
            case 6 -> pick(List.of(
                    "MAXIMUM! " + ball.getBatsman() + " launches " + ball.getBowler() + " into the stands for SIX!",
                    "Huge hit! " + ball.getBatsman() + " clears the boundary rope effortlessly — six runs!",
                    "Clean strike by " + ball.getBatsman() + " off " + ball.getBowler() + " — sails all the way for six!"
            ));
            case 4 -> pick(List.of(
                    "FOUR! Cracked through the gap by " + ball.getBatsman() + " off " + ball.getBowler() + "!",
                    "Excellent shot! " + ball.getBatsman() + " races it away to the fence for four runs.",
                    "Glorious timing! " + ball.getBatsman() + " finds the boundary off " + ball.getBowler() + "."
            ));
            case 3 -> "Superb running between the wickets! " + ball.getBatsman() + " collects three runs.";
            case 2 -> "Well placed into the deep by " + ball.getBatsman() + ". Quick pair of runs taken.";
            case 1 -> pick(List.of(
                    "Just one run from that delivery as " + ball.getBatsman() + " rotates strike.",
                    "Tidy nudge into the gap by " + ball.getBatsman() + " for a single."
            ));
            default -> pick(List.of(
                    "Dot ball! Sharp bowling from " + ball.getBowler() + ", keeping " + ball.getBatsman() + " quiet.",
                    "No run. " + ball.getBowler() + " nails the line and length against " + ball.getBatsman() + "."
            ));
        };
    }

    @Override
    @Async("aiCommentaryExecutor")
    @Transactional
    public void generateAndPublishAiCommentaryAsync(String ballId, String matchId, Ball ball, ScoreboardDto scoreboard) {
        if (!aiClientRouter.isExternalAiEnabled()) {
            return;
        }
        try {
            String systemPrompt = """
                    You are an energetic live T20 cricket commentator for Krikbuzz Live.
                    Write EXACTLY ONE punchy broadcast-style sentence (max 22 words) describing ONLY the exact ball data provided.
                    NEVER invent player names, runs, wickets, shot zones, or scores not in the input. No quotes, no emojis.
                    """;
            String userPrompt = String.format(
                    "Over %d.%d | Batsman: %s | Bowler: %s | Runs: %d | Extras: %d (%s) | Wicket: %s (%s) | Score: %s %d/%d",
                    ball.getOver() - 1, ball.getBall(),
                    ball.getBatsman(), ball.getBowler(),
                    ball.getRuns(), ball.getExtras(),
                    ball.getExtraType() != null ? ball.getExtraType().name() : "none",
                    ball.isWicket(),
                    ball.getDismissalType() != null ? ball.getDismissalType() : "none",
                    scoreboard.battingTeam(), scoreboard.currentScore(), scoreboard.wickets()
            );
            String aiText = aiClientRouter.complete(systemPrompt, userPrompt);
            if (aiText != null && !aiText.isBlank() && aiText.length() <= 280) {
                String trimmed = aiText.trim().replaceAll("^\"|\"$", "");
                ballRepository.findById(ballId).ifPresent(entity -> {
                    if (!entity.isUndone() && !"AI".equals(entity.getCommentarySource())) {
                        entity.setCommentary(trimmed);
                        entity.setCommentarySource("AI");
                        ballRepository.save(entity);
                        broadcaster.broadcastCommentaryUpdate(matchId, entity.getSeq(), trimmed);
                    }
                });
            }
        } catch (Exception ex) {
            log.debug("Async AI commentary fallback retained for seq={}: {}", ball.getSeq(), ex.getMessage());
            ballRepository.findById(ballId).ifPresent(entity -> {
                if ("INSTANT".equals(entity.getCommentarySource())) {
                    entity.setCommentarySource("FALLBACK");
                    ballRepository.save(entity);
                }
            });
        }
    }

    private String pick(List<String> options) {
        return options.get(ThreadLocalRandom.current().nextInt(options.size()));
    }
}
