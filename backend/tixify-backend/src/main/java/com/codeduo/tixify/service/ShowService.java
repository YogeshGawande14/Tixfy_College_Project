package com.codeduo.tixify.service;

import com.codeduo.tixify.entity.Show;
import com.codeduo.tixify.repository.ShowRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.List;

/** Business logic for movie showtimes. */
@Service
public class ShowService {

    private final ShowRepository showRepository;

    public ShowService(ShowRepository showRepository) {
        this.showRepository = showRepository;
    }

    public List<Show> getShowsByMovie(Integer movieId) {
        return showRepository.findByMovieId(movieId);
    }

    public List<Show> getShowsByMovieAndDate(Integer movieId, LocalDate date) {
        return showRepository.findByMovieIdAndShowDate(movieId, date);
    }
}
