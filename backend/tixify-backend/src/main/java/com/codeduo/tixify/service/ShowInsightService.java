package com.codeduo.tixify.service;

import com.codeduo.tixify.entity.Show;
import com.codeduo.tixify.repository.BookingSeatRepository;
import com.codeduo.tixify.repository.SeatRepository;
import com.codeduo.tixify.repository.ShowRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Calculates CrowdSense occupancy levels and finds alternative shows. */
@Service
public class ShowInsightService {

    private final ShowRepository showRepository;
    private final SeatRepository seatRepository;
    private final BookingSeatRepository bookingSeatRepository;

    public ShowInsightService(
            ShowRepository showRepository,
            SeatRepository seatRepository,
            BookingSeatRepository bookingSeatRepository) {
        this.showRepository = showRepository;
        this.seatRepository = seatRepository;
        this.bookingSeatRepository = bookingSeatRepository;
    }

    public Map<String, Object> getCrowdSense(Integer showId) {
        Show show = showRepository.findById(showId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found"));
        return buildInsight(show);
    }

    public List<Map<String, Object>> getAlternativeShows(Integer showId) {
        Show current = showRepository.findById(showId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found"));
        return showRepository.findByMovieId(current.getMovie().getId()).stream()
                .filter(s -> !s.getId().equals(showId))
                .map(this::buildInsight)
                .filter(info -> ((Number) info.get("availableSeats")).intValue() > 0)
                .toList();
    }

    private Map<String, Object> buildInsight(Show show) {
        int totalSeats = seatRepository.findByScreenId(show.getScreen().getId()).size();
        if (totalSeats == 0 && show.getScreen().getTotalSeats() != null) {
            totalSeats = show.getScreen().getTotalSeats();
        }
        int bookedSeats = bookingSeatRepository
                .findByBookingShowIdAndBookingStatusNot(show.getId(), "CANCELLED")
                .size();
        int availableSeats = Math.max(totalSeats - bookedSeats, 0);
        int occupancyPercent = totalSeats > 0 ? Math.round((bookedSeats * 100.0f) / totalSeats) : 0;

        String level = occupancyPercent <= 30 ? "LOW" : (occupancyPercent <= 70 ? "MEDIUM" : "HIGH");

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("showId", show.getId());
        result.put("theaterName", show.getScreen().getTheater().getName());
        result.put("cityName", show.getScreen().getTheater().getCity().getName());
        result.put("showDate", show.getShowDate().toString());
        result.put("startTime", show.getStartTime().toString());
        result.put("ticketPrice", show.getTicketPrice());
        result.put("totalSeats", totalSeats);
        result.put("bookedSeats", bookedSeats);
        result.put("availableSeats", availableSeats);
        result.put("occupancyPercent", occupancyPercent);
        result.put("level", level);
        return result;
    }
}
