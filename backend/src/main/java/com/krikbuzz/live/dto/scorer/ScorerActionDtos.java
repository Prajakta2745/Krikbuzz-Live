package com.krikbuzz.live.dto.scorer;

import java.time.Instant;
import java.util.List;

public record ScorerActionDtos() {
    public record PlayerSelectionRequest(String striker, String nonStriker, String bowler) {}
    public record InningsActionRequest(String action, String resultText) {} // START_SECOND | COMPLETE | RESET_FIRST
    public record RosterDto(String battingTeam, String bowlingTeam, List<String> batters, List<String> bowlers) {}
    public record AuditLogDto(
            String id,
            String matchId,
            Long ballSeq,
            String actorName,
            String action,
            String details,
            Instant createdAt
    ) {}
}
