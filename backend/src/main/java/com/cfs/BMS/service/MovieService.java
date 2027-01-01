package com.cfs.BMS.service;


import com.cfs.BMS.entity.Movie;
import com.cfs.BMS.enums.MovieStatus;
import com.cfs.BMS.repository.MovieRepository;
import com.cfs.BMS.repository.ShowRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MovieService {

    private final MovieRepository movieRepository;
    private final ShowRepository showRepository;

    public Movie addMove(Movie movie)
    {
        validateMovie(movie);
        movie.setTitle(movie.getTitle().trim());
        if (movieRepository.existsByTitleIgnoreCase(movie.getTitle()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A movie with this title already exists.");
        movie.setSlug(uniqueSlug(movie.getSlug(), movie.getTitle(), null));
        if (movie.getStatus() == null) movie.setStatus(MovieStatus.ACTIVE);
        return movieRepository.save(movie);
    }

    @Transactional
    public Movie updateMovie(Long id, Movie changes) {
        Movie movie = movieRepository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found."));
        validateMovie(changes);
        String title = changes.getTitle().trim();
        if (movieRepository.existsByTitleIgnoreCaseAndIdNot(title, id))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A movie with this title already exists.");
        movie.setTitle(title);
        movie.setDescription(changes.getDescription());
        movie.setGenre(changes.getGenre());
        movie.setLanguage(changes.getLanguage());
        movie.setDurationMinutes(changes.getDurationMinutes());
        movie.setRating(changes.getRating());
        movie.setReleaseDate(changes.getReleaseDate());
        movie.setPosterUrl(changes.getPosterUrl());
        movie.setWideBannerUrl(changes.getWideBannerUrl());
        movie.setTrailerUrl(changes.getTrailerUrl());
        movie.setCertification(changes.getCertification());
        movie.setCastCrewJson(changes.getCastCrewJson());
        movie.setSlug(uniqueSlug(changes.getSlug(), title, id));
        return movieRepository.save(movie);
    }

    private void validateMovie(Movie movie) {
        if (movie == null || movie.getTitle() == null || movie.getTitle().isBlank()
                || movie.getPosterUrl() == null || movie.getPosterUrl().isBlank()
                || movie.getDurationMinutes() == null || movie.getDurationMinutes() < 1
                || (movie.getRating() != null && (movie.getRating() < 0 || movie.getRating() > 10)))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Provide a title, poster, positive runtime, and a rating from 0 to 10.");
    }

    private String uniqueSlug(String requested, String title, Long currentId) {
        String base = (requested == null || requested.isBlank() ? title : requested).trim()
                .toLowerCase(java.util.Locale.ROOT).replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
        if (base.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid movie slug.");
        if (currentId == null ? movieRepository.existsBySlugIgnoreCase(base)
                : movieRepository.existsBySlugIgnoreCaseAndIdNot(base, currentId))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A movie with this slug already exists.");
        return base;
    }

    public List<Movie> getAllMovies()
    {
        return movieRepository.findAll().stream().filter(this::isPublicMovie).toList();
    }

    public Movie getMovieById(Long id)
    {
        Movie movie = movieRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found."));
        if (!isPublicMovie(movie)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found.");
        return movie;

    }

    public List<Movie> searchByTitle(String title){
        if (title == null || title.isBlank()) return List.of();
        return movieRepository.findByTitleContainingIgnoreCase(title.trim()).stream()
                .filter(this::isPublicMovie)
                .toList();
    }

    public List<Movie> getByGenre(String genre){
        return movieRepository.findByGenre(genre).stream().filter(this::isPublicMovie).toList();
    }

    public List<Movie> getByLanguage(String language){
        return movieRepository.findByLanguage(language).stream().filter(this::isPublicMovie).toList();
    }

    private boolean isPublicMovie(Movie movie) {
        return movie.getStatus() == null || movie.getStatus() == MovieStatus.ACTIVE || movie.getStatus() == MovieStatus.UPCOMING;
    }

    //update movie
    @Transactional
    public void deleteMovie(Long id) {
        if (!movieRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found");
        }
        if (showRepository.existsByMovieId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This movie has scheduled or historical shows and cannot be deleted.");
        }
        movieRepository.deleteById(id);
    }


}
