package com.krikbuzz.live.controller;

import com.krikbuzz.live.dto.notification.NotificationDtos.*;
import com.krikbuzz.live.security.UserPrincipal;
import com.krikbuzz.live.service.NotificationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @PostMapping("/api/notifications/subscribe")
    public ResponseEntity<Map<String, String>> subscribe(
            @Valid @RequestBody SubscribeRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        notificationService.subscribe(request, principal != null ? principal.getId() : null);
        return ResponseEntity.ok(Map.of("status", "subscribed"));
    }

    @PostMapping("/api/notifications/unsubscribe")
    public ResponseEntity<Map<String, String>> unsubscribe(@Valid @RequestBody UnsubscribeRequest request) {
        notificationService.unsubscribe(request.endpoint());
        return ResponseEntity.ok(Map.of("status", "unsubscribed"));
    }

    @GetMapping("/api/matches/{id}/notifications")
    public ResponseEntity<Map<String, List<NotificationEventDto>>> getRecent(@PathVariable String id) {
        return ResponseEntity.ok(Map.of("notifications", notificationService.getRecentEvents(id)));
    }
}
