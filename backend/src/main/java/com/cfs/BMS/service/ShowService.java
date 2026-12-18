package com.cfs.BMS.service;

import com.cfs.BMS.dto.ShowOccupancyResponse;
import com.cfs.BMS.dto.ShowRequest;
import com.cfs.BMS.entity.Movie;
import com.cfs.BMS.entity.Screen;
import com.cfs.BMS.entity.Show;
import com.cfs.BMS.entity.Theater;
import com.cfs.BMS.enums.TheaterStatus;
import com.cfs.BMS.enums.MovieStatus;
import com.cfs.BMS.repository.BookingRepository;
import com.cfs.BMS.repository.SeatRepository;
import com.cfs.BMS.repository.ShowRepository;
import com.cfs.BMS.repository.TheaterRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class ShowService {

    private final ShowRepository showRepository;
    private final BookingRepository bookingRepository;
    private final SeatRepository seatRepository;
    private final MovieService movieService;
    private final ScreenService screenService;
    private final TheaterRepository theaterRepository;
    private final SeatLayoutPolicyService seatLayoutPolicyService;

    public Show addShow(ShowRequest request) {
        return saveShow(request, null);
    }

    public Show addShowForTheatre(Long theatreId, ShowRequest request) {
        requireActiveTheatre(theatreId);
        if (request == null || request.getScreenId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select one of your theatre's screens.");
        }
        Screen screen = screenService.getScreenById(request.getScreenId());
        if (!Objects.equals(screen.getTheater().getId(), theatreId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only schedule shows on your own screens.");
        }
        return saveShow(request, theatreId);
    }

    private Show saveShow(ShowRequest request, Long requiredTheatreId) {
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
        Movie movie = movieService.getMovieById(request.getMovieId());
        Screen screen = screenService.getScreenById(request.getScreenId());
        if (requiredTheatreId != null && !Objects.equals(screen.getTheater().getId(), requiredTheatreId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only schedule shows on your own screens.");
        }
        if (screen.getTheater().getStatus() != TheaterStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.LOCKED, "Shows cannot be published for an inactive theatre.");
        }
        if (!screen.getTheater().getCity().isActive()) {
            throw new ResponseStatusException(HttpStatus.LOCKED, "Shows cannot be published in a suspended city.");
        }
        Show show = Show.builder()
                .movie(movie)
                .screen(screen)
                .showDate(request.getShowDate())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .ticketPrice(request.getTicketPrice())
                .promoSeatNumber(seatLayoutPolicyService.choosePromoSeatNumber(
                        screen, seatRepository.findByScreenId(screen.getId()), java.util.Set.of()))
                .build();
        return showRepository.save(show);
    }

    public List<Show> getAllShow() {
        return showRepository.findAll().stream().filter(this::isTheatreActive).toList();
    }

    public Show getShowById(Long id) {
        Show show = showRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found."));
        if (!isTheatreActive(show))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found");
        return show;
    }

    public ShowOccupancyResponse getOccupancy(Long showId) {
        Show show = getShowById(showId);
        long totalSeats = seatRepository.countByScreenId(show.getScreen().getId());
        long bookedSeats = Math.min(bookingRepository.countBookedSeatIdsByShowId(showId), totalSeats);
        double percentage = totalSeats == 0 ? 0 : Math.round(bookedSeats * 1000.0 / totalSeats) / 10.0;
        String crowdLevel = percentage <= 40 ? "LOW"
                : percentage <= 75 ? "MODERATE"
                : percentage < 100 ? "HIGH" : "FULL";
        return new ShowOccupancyResponse(showId, bookedSeats, totalSeats, percentage, crowdLevel);
    }

    public List<Show> getShowByMovie(Long movieId) {
        return showRepository.findByMovieIdAndShowDateGreaterThanEqualOrderByShowDateAscStartTimeAsc(movieId, LocalDate.now())
                .stream().filter(this::isTheatreActive).toList();
    }

    public List<Show> getShowByMovieAndDate(Long movieId, LocalDate date) {
        return showRepository.findByMovieIdAndShowDateOrderByStartTimeAsc(movieId, date)
                .stream().filter(this::isTheatreActive).toList();
    }

    public List<Show> getUpcomingShowsByCity(Long cityId) {
        return showRepository.findByScreen_Theater_City_IdAndShowDateGreaterThanEqualOrderByShowDateAscStartTimeAsc(cityId, LocalDate.now())
                .stream().filter(this::isTheatreActive).toList();
    }

    public List<Show> getTheatreShows(Long theatreId) {
        requireActiveTheatre(theatreId);
        return showRepository.findByScreen_Theater_IdOrderByShowDateAscStartTimeAsc(theatreId);
    }

    public Show updateTheatreShow(Long theatreId, Long showId, ShowRequest request) {
        requireActiveTheatre(theatreId);
        Show existing = showRepository.findById(showId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found"));
        if (!Objects.equals(existing.getScreen().getTheater().getId(), theatreId))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only update your theatre's shows.");
        validateShowRequest(request);
        Screen screen = screenService.getScreenById(request.getScreenId());
        if (!Objects.equals(screen.getTheater().getId(), theatreId))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only move a show to your own screen.");
        Long previousScreenId = existing.getScreen().getId();
        existing.setMovie(movieService.getMovieById(request.getMovieId()));
        if (!Objects.equals(previousScreenId, screen.getId())) {
            existing.setPromoSeatNumber(seatLayoutPolicyService.choosePromoSeatNumber(
                    screen, seatRepository.findByScreenId(screen.getId()), java.util.Set.of()));
        }
        existing.setScreen(screen);
        existing.setShowDate(request.getShowDate());
        existing.setStartTime(request.getStartTime());
        existing.setEndTime(request.getEndTime());
        existing.setTicketPrice(request.getTicketPrice());
        return showRepository.save(existing);
    }

    @org.springframework.transaction.annotation.Transactional
    public void deleteTheatreShow(Long theatreId, Long showId) {
        requireActiveTheatre(theatreId);
        Show show = showRepository.findById(showId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found"));
        if (!Objects.equals(show.getScreen().getTheater().getId(), theatreId))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only delete your theatre's shows.");
        if (bookingRepository.existsByShowId(showId))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A show with booking records cannot be deleted.");
        showRepository.delete(show);
    }

    private void validateShowRequest(ShowRequest request) {
        if (request == null || request.getMovieId() == null || request.getScreenId() == null
                || request.getShowDate() == null || request.getStartTime() == null
                || request.getTicketPrice() == null || request.getTicketPrice() <= 0
                || request.getShowDate().isBefore(LocalDate.now())
                || (request.getEndTime() != null && !request.getEndTime().isAfter(request.getStartTime())))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide a valid movie, screen, future date, time, and ticket price.");
    }

    private void requireActiveTheatre(Long theatreId) {
        Theater theatre = theaterRepository.findById(theatreId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Theatre not found"));
        if (theatre.getStatus() != TheaterStatus.ACTIVE || theatre.getCity() == null || !theatre.getCity().isActive())
            throw new ResponseStatusException(HttpStatus.LOCKED, "This theatre is not active.");
    }

    private boolean isTheatreActive(Show show) {
        return show.getScreen() != null && show.getScreen().getTheater() != null
                && show.getScreen().getTheater().getStatus() == TheaterStatus.ACTIVE
                && show.getScreen().getTheater().getCity() != null
                && show.getScreen().getTheater().getCity().isActive()
                && (show.getOperationalStatus() == null || "ACTIVE".equals(show.getOperationalStatus()))
                && (show.getMovie().getStatus() == null || show.getMovie().getStatus() == MovieStatus.ACTIVE
                || show.getMovie().getStatus() == MovieStatus.UPCOMING);
    }
}
