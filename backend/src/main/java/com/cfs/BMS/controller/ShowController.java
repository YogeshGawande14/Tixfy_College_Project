package com.cfs.BMS.controller;

import com.cfs.BMS.dto.ShowOccupancyResponse;
import com.cfs.BMS.dto.ShowRequest;
import com.cfs.BMS.entity.Show;
import com.cfs.BMS.service.ShowService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/shows")
@RequiredArgsConstructor
public class ShowController {

    private final ShowService showService;

    @PostMapping
    public ResponseEntity<Show> addShow(@RequestBody ShowRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(showService.addShow(request));
    }

    @GetMapping
    public ResponseEntity<List<Show>> getAllShows() {
        return ResponseEntity.ok(showService.getAllShow());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Show> getShowById(@PathVariable Long id) {
        return ResponseEntity.ok(showService.getShowById(id));
    }

    @GetMapping("/{id}/occupancy")
    public ResponseEntity<ShowOccupancyResponse> getOccupancy(@PathVariable Long id) {
        return ResponseEntity.ok(showService.getOccupancy(id));
    }

    @GetMapping("/movie/{movieId}")
    public ResponseEntity<List<Show>> getshowByMovie(@PathVariable Long movieId) {
        return ResponseEntity.ok(showService.getShowByMovie(movieId));
    }

    @GetMapping("/city/{cityId}")
    public ResponseEntity<List<Show>> getUpcomingShowsByCity(@PathVariable Long cityId) {
        return ResponseEntity.ok(showService.getUpcomingShowsByCity(cityId));
    }

    @GetMapping("/movie/{movieId}/date")
    public ResponseEntity<List<Show>> getShowByMovieAndDate(
            @PathVariable Long movieId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(showService.getShowByMovieAndDate(movieId, date));
    }
}