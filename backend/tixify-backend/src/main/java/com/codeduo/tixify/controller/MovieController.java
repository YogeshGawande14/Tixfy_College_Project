package com.codeduo.tixify.controller;

import com.codeduo.tixify.entity.Movie;
import com.codeduo.tixify.service.MovieService;
import org.springframework.web.bind.annotation.*;
import java.util.List;

/** REST endpoints for movies and movie search. */
@RestController
@RequestMapping("/api/movies")
public class MovieController {

    private final MovieService movieService;

    public MovieController(MovieService movieService) {
        this.movieService = movieService;
    }

    @GetMapping
    public List<Movie> getAllMovies() {
        return movieService.getAllMovies();
    }

    @GetMapping("/{id}")
    public Movie getMovie(@PathVariable Integer id) {
        return movieService.getMovieById(id);
    }

    @GetMapping("/search")
    public List<Movie> searchMovies(@RequestParam String title) {
        return movieService.searchMovies(title);
    }
}
