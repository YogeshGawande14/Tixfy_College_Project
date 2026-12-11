package com.codeduo.tixify.controller;

import com.codeduo.tixify.entity.Show;
import com.codeduo.tixify.service.ShowService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

/** REST endpoints for movie showtimes. */
@RestController
@RequestMapping("/api/shows")
public class ShowController {

    private final ShowService showService;

    public ShowController(ShowService showService) {
        this.showService = showService;
    }

    @GetMapping("/movie/{id}")
    public List<Show> getShowsByMovie(@PathVariable Integer id) {
        return showService.getShowsByMovie(id);
    }

    @GetMapping("/movie/{id}/date")
    public List<Show> getShowsByMovieAndDate(
            @PathVariable Integer id,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return showService.getShowsByMovieAndDate(id, date);
    }
}
