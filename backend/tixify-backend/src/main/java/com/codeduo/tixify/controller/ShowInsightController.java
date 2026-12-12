package com.codeduo.tixify.controller;

import com.codeduo.tixify.service.ShowInsightService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** REST endpoints for CrowdSense occupancy and Alternative Show Finder. */
@RestController
@RequestMapping("/api/shows")
public class ShowInsightController {

    private final ShowInsightService showInsightService;

    public ShowInsightController(ShowInsightService showInsightService) {
        this.showInsightService = showInsightService;
    }

    @GetMapping("/{showId}/crowdsense")
    public Map<String, Object> getCrowdSense(@PathVariable Integer showId) {
        return showInsightService.getCrowdSense(showId);
    }

    @GetMapping("/{showId}/alternatives")
    public List<Map<String, Object>> getAlternativeShows(@PathVariable Integer showId) {
        return showInsightService.getAlternativeShows(showId);
    }
}
