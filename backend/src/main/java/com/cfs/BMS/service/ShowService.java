package com.cfs.BMS.service;


import com.cfs.BMS.dto.ShowRequest;
import com.cfs.BMS.entity.Movie;
import com.cfs.BMS.entity.Screen;
import com.cfs.BMS.entity.Show;
import com.cfs.BMS.entity.Theater;
import com.cfs.BMS.repository.ShowRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ShowService {

    private final ShowRepository showRepository;
    private final MovieService movieService;
    private final ScreenService screenService;

    //addshow
    public Show addShow(ShowRequest request)
    {
        if (request.getMovieId() == null || request.getScreenId() == null
                || request.getShowDate() == null || request.getStartTime() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Movie, screen, date, and start time are required");
        }
        if (request.getShowDate().isBefore(LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Show date must be today or later");
        }
        if (request.getEndTime() != null && !request.getEndTime().isAfter(request.getStartTime())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End time must be after start time");
        }
        if (request.getTicketPrice() == null || request.getTicketPrice() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ticket price must be greater than zero");
        }
        Movie movie =movieService.getMovieById(request.getMovieId());
        Screen screen=screenService.getScreenById(request.getScreenId());
        Show show=Show.builder()
                .movie(movie)
                .screen(screen)
                .showDate(request.getShowDate())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .ticketPrice(request.getTicketPrice())
                .build();

        return showRepository.save(show);
    }

    public List<Show> getAllShow()
    {
        return showRepository.findAll();
    }
    public Show getShowById(Long id)
    {
        return showRepository.findById(id)
                .orElseThrow(()->new RuntimeException("Show not found with id: "+id));

    }

    public List<Show> getShowByMovie(Long movieId)
    {
        return showRepository.findByMovieId(movieId);
    }

    public List<Show> getShowByMovieAndDate(Long movieId, LocalDate date)
    {
        return showRepository.findByMovieIdAndShowDate(movieId,date);
    }

    public List<Show> getUpcomingShowsByCity(Long cityId) {
        return showRepository.findByScreen_Theater_City_IdAndShowDateGreaterThanEqualOrderByShowDateAscStartTimeAsc(cityId, LocalDate.now());
    }

    //getShowByScreen

}
