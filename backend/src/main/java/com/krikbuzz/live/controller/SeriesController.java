package com.krikbuzz.live.controller;

import com.krikbuzz.live.dto.match.SeriesDto;
import com.krikbuzz.live.service.MatchAnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/series")
@RequiredArgsConstructor
public class SeriesController {

    private final MatchAnalyticsService analyticsService;

    @GetMapping
    public ResponseEntity<Map<String, List<SeriesDto>>> listSeries() {
        return ResponseEntity.ok(Map.of("series", analyticsService.listSeries()));
    }
}
