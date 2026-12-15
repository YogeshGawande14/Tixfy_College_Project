package com.cfs.BMS.service;

import com.cfs.BMS.dto.TheatreStatusRequest;
import com.cfs.BMS.dto.TheatreApplicationResponse;
import com.cfs.BMS.entity.Theater;
import com.cfs.BMS.entity.City;
import com.cfs.BMS.entity.Movie;
import com.cfs.BMS.entity.Show;
import com.cfs.BMS.entity.Booking;
import com.cfs.BMS.enums.TheaterStatus;
import com.cfs.BMS.enums.MovieStatus;
import com.cfs.BMS.repository.TheaterRepository;
import com.cfs.BMS.repository.CityRepository;
import com.cfs.BMS.repository.MovieRepository;
import com.cfs.BMS.repository.ShowRepository;
import com.cfs.BMS.repository.BookingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;

@Service
@RequiredArgsConstructor
public class SuperAdminService {
    private final TheaterRepository theaterRepository;
    private final CityRepository cityRepository;
    private final MovieRepository movieRepository;
    private final ShowRepository showRepository;
    private final BookingRepository bookingRepository;

    @Transactional(readOnly = true)
    public List<TheatreApplicationResponse> getTheatres(String filter) {
        List<Theater> theatres;
        if (filter == null || filter.isBlank() || "ALL".equalsIgnoreCase(filter))
            theatres = theaterRepository.findAllByOrderByCreatedAtDesc();
        else theatres = theaterRepository.findByStatusOrderByCreatedAtDesc(parseStatus(filter));
        return theatres.stream().map(this::toResponse).toList();
    }

    @Transactional
    public TheatreApplicationResponse updateTheatreStatus(Long id, TheatreStatusRequest request, Long adminId) {
        if (request == null || request.status() == null || request.status().isBlank())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a theatre status.");
        Theater theatre = theaterRepository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Theatre application not found."));
        TheaterStatus next = parseStatus(request.status());
        TheaterStatus current = theatre.getStatus();
        boolean allowed = (current == TheaterStatus.PENDING && (next == TheaterStatus.ACTIVE || next == TheaterStatus.REJECTED))
                || (current == TheaterStatus.ACTIVE && next == TheaterStatus.SUSPENDED)
                || (current == TheaterStatus.SUSPENDED && next == TheaterStatus.ACTIVE);
        if (!allowed) throw new ResponseStatusException(HttpStatus.CONFLICT,
                "That status change is not allowed from " + current + ".");
        if (next == TheaterStatus.REJECTED && blank(request.rejectionReason()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Add a short reason when rejecting an application.");
        if (next == TheaterStatus.SUSPENDED && blank(request.suspensionReason()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Add a reason before suspending this theatre.");
        theatre.setStatus(next);
        theatre.setRejectionReason(next == TheaterStatus.REJECTED ? request.rejectionReason().trim() : null);
        if (next == TheaterStatus.SUSPENDED) {
            theatre.setSuspensionReason(request.suspensionReason().trim());
            theatre.setSuspendedAt(LocalDateTime.now());
            theatre.setSuspendedByAdminId(adminId);
            suspendShows(showRepository.findByScreen_Theater_Id(theatre.getId()), adminId);
        } else if (next == TheaterStatus.ACTIVE && current == TheaterStatus.SUSPENDED) {
            theatre.setSuspensionReason(null);
            theatre.setSuspendedAt(null);
            theatre.setSuspendedByAdminId(null);
            reactivateShows(showRepository.findByScreen_Theater_Id(theatre.getId()));
        }
        return toResponse(theaterRepository.save(theatre));
    }

    @Transactional(readOnly = true)
    public List<Movie> getMovies() {
        return movieRepository.findAll().stream().sorted(Comparator.comparing(Movie::getTitle,
                String.CASE_INSENSITIVE_ORDER)).toList();
    }

    @Transactional
    public Movie updateMovieStatus(Long id, String status, String reason, Long adminId) {
        Movie movie = movieRepository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found."));
        MovieStatus next = parseMovieStatus(status);
        if (next == MovieStatus.SUSPENDED && blank(reason))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Add a reason before suspending this movie.");
        if (next == MovieStatus.SUSPENDED) {
            if (movie.getStatus() != MovieStatus.SUSPENDED) movie.setStatusBeforeSuspension(movie.getStatus());
            movie.setStatus(next);
            movie.setSuspensionReason(reason.trim());
            movie.setSuspendedAt(LocalDateTime.now());
            movie.setSuspendedByAdminId(adminId);
            suspendShows(showRepository.findByMovieId(id), adminId);
        } else {
            movie.setStatus(movie.getStatusBeforeSuspension() == null ? MovieStatus.ACTIVE : movie.getStatusBeforeSuspension());
            movie.setStatusBeforeSuspension(null);
            movie.setSuspensionReason(null);
            movie.setSuspendedAt(null);
            movie.setSuspendedByAdminId(null);
            reactivateShows(showRepository.findByMovieId(id));
        }
        return movieRepository.save(movie);
    }

    @Transactional(readOnly = true)
    public List<City> getCities() {
        return cityRepository.findAll().stream().sorted(Comparator.comparing(City::getName,
                String.CASE_INSENSITIVE_ORDER)).toList();
    }

    @Transactional
    public City updateCityStatus(Long id, boolean active, String reason, Long adminId) {
        City city = cityRepository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "City not found."));
        if (!active && blank(reason))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Add a reason before suspending this city.");
        city.setActive(active);
        city.setSuspensionReason(active ? null : reason.trim());
        city.setSuspendedAt(active ? null : LocalDateTime.now());
        city.setSuspendedByAdminId(active ? null : adminId);
        if (!active) suspendShows(showRepository.findByScreen_Theater_City_Id(id), adminId);
        else reactivateShows(showRepository.findByScreen_Theater_City_Id(id));
        return cityRepository.save(city);
    }

    private void suspendShows(List<Show> shows, Long adminId) {
        LocalDate today = LocalDate.now();
        for (Show show : shows) {
            if (show.getShowDate() == null || show.getShowDate().isBefore(today)) continue;
            show.setOperationalStatus("SUSPENDED_BY_ADMIN");
            for (Booking booking : bookingRepository.findByShowId(show.getId())) {
                if (booking.getStatus() == com.cfs.BMS.enums.BookingStatus.CONFIRMED
                        && booking.getPaymentStatus() == com.cfs.BMS.enums.PaymentStatus.PAID) {
                    booking.setRefundReview(true);
                }
            }
        }
        showRepository.saveAll(shows.stream().filter(show -> show.getShowDate() != null
                && !show.getShowDate().isBefore(today)).toList());
    }

    private void reactivateShows(List<Show> shows) {
        LocalDate today = LocalDate.now();
        for (Show show : shows) {
            if ("SUSPENDED_BY_ADMIN".equals(show.getOperationalStatus()) && show.getShowDate() != null
                    && !show.getShowDate().isBefore(today)) show.setOperationalStatus("ACTIVE");
        }
        showRepository.saveAll(shows);
    }

    private TheatreApplicationResponse toResponse(Theater theatre) {
        var manager = theatre.getManager();
        return new TheatreApplicationResponse(theatre.getId(), theatre.getName(),
                theatre.getCity() == null ? "" : theatre.getCity().getName(), theatre.getAddress(),
                theatre.getTotalScreens(), theatre.getSeatingCapacity(), theatre.getLicenseNumber(),
                theatre.getStatus() == null ? "" : theatre.getStatus().name(), theatre.getRejectionReason(),
                theatre.getSuspensionReason(), theatre.getSuspendedAt(),
                theatre.getCreatedAt(), manager == null ? null : manager.getId(),
                manager == null ? "" : manager.getName(), manager == null ? "" : manager.getEmail(),
                manager == null ? "" : manager.getPhone());
    }

    private TheaterStatus parseStatus(String value) {
        try { return TheaterStatus.valueOf(value.trim().toUpperCase()); }
        catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Status must be PENDING, ACTIVE, REJECTED, or SUSPENDED.");
        }
    }

    private MovieStatus parseMovieStatus(String value) {
        if (value == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a movie status.");
        try {
            MovieStatus status = MovieStatus.valueOf(value.trim().toUpperCase());
            if (status != MovieStatus.ACTIVE && status != MovieStatus.SUSPENDED)
                throw new IllegalArgumentException();
            return status;
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Movie status must be ACTIVE or SUSPENDED.");
        }
    }

    private boolean blank(String value) { return value == null || value.isBlank(); }
}
