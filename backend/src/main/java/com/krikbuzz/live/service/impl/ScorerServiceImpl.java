package com.krikbuzz.live.service.impl;

import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.dto.scorer.ManualScoreRequest;
import com.krikbuzz.live.dto.scorer.ScorerActionDtos.*;
import com.krikbuzz.live.entity.*;
import com.krikbuzz.live.exception.BadRequestException;
import com.krikbuzz.live.exception.ResourceNotFoundException;
import com.krikbuzz.live.repository.BallRepository;
import com.krikbuzz.live.repository.MatchRepository;
import com.krikbuzz.live.repository.ScoringAuditLogRepository;
import com.krikbuzz.live.security.UserPrincipal;
import com.krikbuzz.live.service.*;
import com.krikbuzz.live.simulator.MatchRosterProvider;
import com.krikbuzz.live.websocket.MatchEventBroadcaster;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ScorerServiceImpl implements ScorerService {

    private final MatchRepository matchRepository;
    private final MatchService matchService;
    private final BallRepository ballRepository;
    private final BallService ballService;
    private final ScoreboardService scoreboardService;
    private final ScoringAuditLogRepository auditLogRepository;
    private final MatchRosterProvider rosterProvider;
    private final MatchEventBroadcaster broadcaster;
    private final NotificationService notificationService;
    private final AiInsightsService aiInsightsService;

    @Override
    @Transactional
    public ScoreboardDto recordManualDelivery(String matchId, ManualScoreRequest req, UserPrincipal actor) {
        Match match = matchService.getMatchOrThrow(matchId);
        ExtraType extraType = parseExtraType(req.extraType());
        boolean isLegal = (extraType != ExtraType.WIDE && extraType != ExtraType.NO_BALL);

        String battingTeam = match.getCurrentInnings() == 1 ? match.getTeamA() : match.getTeamB();
        String bowlingTeam = match.getCurrentInnings() == 1 ? match.getTeamB() : match.getTeamA();

        String batsman = notBlank(req.batsman(), notBlank(match.getCurrentStriker(), rosterProvider.getBatter(battingTeam, 0)));
        String nonStriker = notBlank(req.nonStriker(), notBlank(match.getCurrentNonStriker(), rosterProvider.getBatter(battingTeam, 1)));
        String bowler = notBlank(req.bowler(), notBlank(match.getCurrentBowler(), rosterProvider.getBowler(bowlingTeam, 0)));

        Ball incoming = Ball.builder()
                .batsman(batsman)
                .nonStriker(nonStriker)
                .bowler(bowler)
                .runs(req.runs())
                .extras(req.extras())
                .extraType(extraType)
                .legal(isLegal)
                .wicket(req.isWicket())
                .dismissalType(req.isWicket() ? notBlank(req.dismissalType(), "out") : null)
                .pitchX(req.pitchX())
                .pitchY(req.pitchY())
                .wagonAngle(req.wagonAngle())
                .wagonDistance(req.wagonDistance())
                .commentarySource("INSTANT")
                .commentary("")
                .build();

        ScoreboardDto sb = ballService.recordDelivery(matchId, incoming);

        // Rotate strike automatically on odd runs off bat or end of legal over
        Match updatedMatch = matchService.getMatchOrThrow(matchId);
        String nextStriker = batsman;
        String nextNonStriker = nonStriker;
        if (req.runs() % 2 == 1) {
            nextStriker = nonStriker;
            nextNonStriker = batsman;
        }
        if (isLegal && updatedMatch.getLegalBalls() > 0 && updatedMatch.getLegalBalls() % 6 == 0) {
            String tmp = nextStriker;
            nextStriker = nextNonStriker;
            nextNonStriker = tmp;
        }
        updatedMatch.setCurrentStriker(nextStriker);
        updatedMatch.setCurrentNonStriker(nextNonStriker);
        updatedMatch.setCurrentBowler(bowler);
        matchRepository.save(updatedMatch);

        String details = String.format("Seq #%d | %s to %s | %d+%d%s%s",
                sb.latestSeq(), bowler, batsman, req.runs(), req.extras(),
                extraType != null ? " " + extraType.name() : "",
                req.isWicket() ? " WICKET (" + notBlank(req.dismissalType(), "out") + ")" : "");
        logAudit(matchId, null, sb.latestSeq(), actor, "SCORE", details);

        return scoreboardService.getScoreboard(matchId);
    }

    @Override
    @Transactional
    public ScoreboardDto undoLastDelivery(String matchId, UserPrincipal actor) {
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));

        Ball lastActive = ballRepository.findTopByMatchIdAndUndoneFalseOrderBySeqDesc(matchId)
                .orElseThrow(() -> new BadRequestException("No deliveries available to undo"));

        lastActive.setUndone(true);
        ballRepository.save(lastActive);

        // Recompute current innings totals cleanly from remaining active balls
        List<Ball> remaining = ballRepository.findByMatchIdAndInningsAndUndoneFalseOrderBySeqAsc(
                matchId, lastActive.getInnings()
        );
        int score = 0, wickets = 0, legalBalls = 0;
        for (Ball b : remaining) {
            score += b.getRuns() + b.getExtras();
            if (b.isWicket()) wickets++;
            if (b.isLegal()) legalBalls++;
        }
        match.setCurrentInnings(lastActive.getInnings());
        match.setCurrentScore(score);
        match.setWickets(wickets);
        match.setLegalBalls(legalBalls);
        match.setStatus(MatchStatus.LIVE);
        matchRepository.save(match);

        logAudit(matchId, lastActive.getId(), lastActive.getSeq(), actor, "UNDO",
                "Undid seq #" + lastActive.getSeq() + " (" + lastActive.getBatsman() + ", "
                        + (lastActive.getRuns() + lastActive.getExtras()) + " runs"
                        + (lastActive.isWicket() ? ", WICKET" : "") + ")");

        ScoreboardDto sb = scoreboardService.getScoreboard(matchId);
        broadcaster.broadcastBallUndone(matchId, lastActive.getSeq(), sb);
        return sb;
    }

    @Override
    @Transactional
    public ScoreboardDto swapStrike(String matchId, UserPrincipal actor) {
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));
        String s = match.getCurrentStriker();
        String ns = match.getCurrentNonStriker();
        match.setCurrentStriker(ns);
        match.setCurrentNonStriker(s);
        matchRepository.save(match);
        logAudit(matchId, null, null, actor, "STRIKE_SWAP", "Swapped strike: " + ns + " now on strike");
        ScoreboardDto sb = scoreboardService.getScoreboard(matchId);
        broadcaster.broadcastScoreboardUpdate(matchId, sb);
        return sb;
    }

    @Override
    @Transactional
    public ScoreboardDto selectPlayers(String matchId, PlayerSelectionRequest req, UserPrincipal actor) {
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));
        if (req.striker() != null && !req.striker().isBlank()) match.setCurrentStriker(req.striker().trim());
        if (req.nonStriker() != null && !req.nonStriker().isBlank()) match.setCurrentNonStriker(req.nonStriker().trim());
        if (req.bowler() != null && !req.bowler().isBlank()) match.setCurrentBowler(req.bowler().trim());
        matchRepository.save(match);
        logAudit(matchId, null, null, actor, "SELECT_PLAYERS",
                "Set Striker=" + match.getCurrentStriker() + ", NonStriker=" + match.getCurrentNonStriker() + ", Bowler=" + match.getCurrentBowler());
        ScoreboardDto sb = scoreboardService.getScoreboard(matchId);
        broadcaster.broadcastScoreboardUpdate(matchId, sb);
        return sb;
    }

    @Override
    @Transactional
    public ScoreboardDto manageInnings(String matchId, InningsActionRequest req, UserPrincipal actor) {
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));
        String action = req.action() == null ? "" : req.action().trim().toUpperCase();

        switch (action) {
            case "START_SECOND" -> {
                int firstScore = match.getCurrentScore();
                match.setFirstInningsScore(firstScore);
                match.setTarget(firstScore + 1);
                match.setCurrentInnings(2);
                match.setCurrentScore(0);
                match.setWickets(0);
                match.setLegalBalls(0);
                match.setStatus(MatchStatus.LIVE);
                match.setCurrentStriker(rosterProvider.getBatter(match.getTeamB(), 0));
                match.setCurrentNonStriker(rosterProvider.getBatter(match.getTeamB(), 1));
                match.setCurrentBowler(rosterProvider.getBowler(match.getTeamA(), 0));
                aiInsightsService.generateInningsSummaryAsync(matchId, 1);
                notificationService.emitOnce(matchId, matchId + ":inn1:end", "INNINGS_COMPLETE",
                        "Innings 1 Completed!", match.getTeamA() + " scored " + firstScore + ". Target: " + (firstScore + 1));
            }
            case "COMPLETE" -> {
                match.setStatus(MatchStatus.COMPLETED);
                String result = notBlank(req.resultText(), "Match completed by official scorer.");
                match.setResultText(result);
                aiInsightsService.generateMatchRecapAsync(matchId, result);
                notificationService.emitOnce(matchId, matchId + ":complete", "MATCH_COMPLETE",
                        "Match Finished!", result);
            }
            case "RESET_FIRST" -> {
                match.setFirstInningsScore(null);
                match.setTarget(null);
                match.setResultText(null);
                match.setCurrentInnings(1);
                match.setCurrentScore(0);
                match.setWickets(0);
                match.setLegalBalls(0);
                match.setStatus(MatchStatus.LIVE);
            }
            default -> throw new BadRequestException("Unsupported innings action: " + req.action());
        }
        matchRepository.save(match);
        logAudit(matchId, null, null, actor, action, "Innings action executed: " + action);
        ScoreboardDto sb = scoreboardService.getScoreboard(matchId);
        broadcaster.broadcastScoreboardUpdate(matchId, sb);
        return sb;
    }

    @Override
    @Transactional(readOnly = true)
    public RosterDto getRoster(String matchId) {
        Match match = matchService.getMatchOrThrow(matchId);
        String batTeam = match.getCurrentInnings() == 1 ? match.getTeamA() : match.getTeamB();
        String bowlTeam = match.getCurrentInnings() == 1 ? match.getTeamB() : match.getTeamA();
        return new RosterDto(
                batTeam, bowlTeam,
                rosterProvider.getAllBatters(batTeam),
                rosterProvider.getAllBowlers(bowlTeam)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogDto> getAuditLogs(String matchId) {
        return auditLogRepository.findTop100ByMatchIdOrderByCreatedAtDesc(matchId).stream()
                .map(l -> new AuditLogDto(l.getId(), l.getMatchId(), l.getBallSeq(), l.getActorName(), l.getAction(), l.getDetails(), l.getCreatedAt()))
                .toList();
    }

    private void logAudit(String matchId, String ballId, Long seq, UserPrincipal actor, String action, String details) {
        auditLogRepository.save(ScoringAuditLog.builder()
                .matchId(matchId)
                .ballId(ballId)
                .ballSeq(seq)
                .actorUserId(actor.getId())
                .actorName(actor.getName())
                .action(action)
                .details(details)
                .build());
    }

    private ExtraType parseExtraType(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return ExtraType.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid extraType: " + raw);
        }
    }

    private String notBlank(String candidate, String fallback) {
        return (candidate != null && !candidate.isBlank()) ? candidate.trim() : fallback;
    }
}
