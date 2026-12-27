package com.krikbuzz.live.controller;

import com.krikbuzz.live.ai.AiClientRouter;
import com.krikbuzz.live.entity.MatchStatus;
import com.krikbuzz.live.entity.Role;
import com.krikbuzz.live.entity.User;
import com.krikbuzz.live.exception.BadRequestException;
import com.krikbuzz.live.exception.ResourceNotFoundException;
import com.krikbuzz.live.repository.*;
import com.krikbuzz.live.util.AdminTelemetryTracker;
import com.krikbuzz.live.websocket.MatchEventBroadcaster;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final UserRepository userRepository;
    private final MatchRepository matchRepository;
    private final BallRepository ballRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final PredictionRepository predictionRepository;
    private final MatchEventBroadcaster broadcaster;
    private final AiClientRouter aiClientRouter;
    private final AdminTelemetryTracker telemetryTracker;

    @Value("${app.simulator.enabled:true}")
    private boolean simulatorEnabled;

    @Value("${app.redis.enabled:false}")
    private boolean redisEnabled;

    public record AdminUserRow(String id, String name, String email, String role, Instant createdAt) {}
    public record RoleUpdateRequest(String role) {}

    @GetMapping("/overview")
    public ResponseEntity<Map<String, Object>> overview() {
        var matches = matchRepository.findAll();
        long liveMatches = matches.stream().filter(m -> m.getStatus() == MatchStatus.LIVE).count();
        long totalDeliveries = ballRepository.count();
        long totalChats = chatMessageRepository.count();
        long totalPredictions = predictionRepository.count();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("totalUsers", userRepository.count());
        res.put("totalMatches", matches.size());
        res.put("activeMatches", liveMatches);
        res.put("websocketConnections", broadcaster.totalActiveConnections());
        res.put("totalDeliveries", totalDeliveries);
        res.put("chatMessages", totalChats);
        res.put("totalPredictions", totalPredictions);
        res.put("moderationBlocked", telemetryTracker.getModerationBlockedCount());
        res.put("rateLimitViolations", telemetryTracker.getRateLimitCount());
        res.put("simulatorEnabled", simulatorEnabled);
        res.put("redisEnabled", redisEnabled);
        res.put("aiProvider", aiClientRouter.activeProvider());
        res.put("aiExternalEnabled", aiClientRouter.isExternalAiEnabled());
        res.put("aiTotalCalls", aiClientRouter.getTotalCalls());
        res.put("aiTotalErrors", aiClientRouter.getTotalErrors());
        res.put("aiLastError", aiClientRouter.getLastError());
        res.put("databaseStatus", "CONNECTED");
        res.put("serverStatus", "UP");
        res.put("timestamp", Instant.now());
        return ResponseEntity.ok(res);
    }

    @GetMapping("/users")
    public ResponseEntity<List<AdminUserRow>> listUsers() {
        List<AdminUserRow> users = userRepository.findAll().stream()
                .sorted(Comparator.comparing(User::getCreatedAt).reversed())
                .map(u -> new AdminUserRow(u.getId(), u.getName(), u.getEmail(), u.getRole().name(), u.getCreatedAt()))
                .toList();
        return ResponseEntity.ok(users);
    }

    @PatchMapping("/users/{userId}/role")
    public ResponseEntity<AdminUserRow> updateRole(
            @PathVariable String userId,
            @RequestBody RoleUpdateRequest request
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        Role newRole;
        try {
            newRole = Role.valueOf(request.role().trim().toUpperCase());
        } catch (Exception ex) {
            throw new BadRequestException("Role must be FAN or ADMIN");
        }
        user.setRole(newRole);
        User saved = userRepository.save(user);
        return ResponseEntity.ok(new AdminUserRow(saved.getId(), saved.getName(), saved.getEmail(), saved.getRole().name(), saved.getCreatedAt()));
    }

    @GetMapping("/moderation")
    public ResponseEntity<Map<String, Object>> moderation() {
        return ResponseEntity.ok(Map.of(
                "blockedCount", telemetryTracker.getModerationBlockedCount(),
                "rateLimitCount", telemetryTracker.getRateLimitCount(),
                "events", telemetryTracker.getRecentEvents()
        ));
    }
}
