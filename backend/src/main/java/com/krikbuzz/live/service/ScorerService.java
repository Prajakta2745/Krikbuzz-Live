package com.krikbuzz.live.service;

import com.krikbuzz.live.dto.match.ScoreboardDto;
import com.krikbuzz.live.dto.scorer.ManualScoreRequest;
import com.krikbuzz.live.dto.scorer.ScorerActionDtos.*;
import com.krikbuzz.live.security.UserPrincipal;

import java.util.List;

public interface ScorerService {
    ScoreboardDto recordManualDelivery(String matchId, ManualScoreRequest request, UserPrincipal actor);
    ScoreboardDto undoLastDelivery(String matchId, UserPrincipal actor);
    ScoreboardDto swapStrike(String matchId, UserPrincipal actor);
    ScoreboardDto selectPlayers(String matchId, PlayerSelectionRequest request, UserPrincipal actor);
    ScoreboardDto manageInnings(String matchId, InningsActionRequest request, UserPrincipal actor);
    RosterDto getRoster(String matchId);
    List<AuditLogDto> getAuditLogs(String matchId);
}
