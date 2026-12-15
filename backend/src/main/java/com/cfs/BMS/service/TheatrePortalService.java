package com.cfs.BMS.service;

import com.cfs.BMS.dto.ScreenRequest;
import com.cfs.BMS.dto.TheatreBookingResponse;
import com.cfs.BMS.dto.TheatreDashboardResponse;
import com.cfs.BMS.entity.Screen;
import com.cfs.BMS.entity.Seat;
import com.cfs.BMS.entity.Theater;
import com.cfs.BMS.enums.PaymentStatus;
import com.cfs.BMS.enums.SeatType;
import com.cfs.BMS.enums.TheaterStatus;
import com.cfs.BMS.repository.BookingRepository;
import com.cfs.BMS.repository.ScreenRepository;
import com.cfs.BMS.repository.SeatRepository;
import com.cfs.BMS.repository.ShowRepository;
import com.cfs.BMS.repository.TheaterRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TheatrePortalService {
    private final TheaterRepository theaterRepository;
    private final ScreenRepository screenRepository;
    private final SeatRepository seatRepository;
    private final ShowRepository showRepository;
    private final BookingRepository bookingRepository;
    private final ScreenService screenService;

    @Transactional(readOnly = true)
    public TheatreDashboardResponse dashboard(Long theatreId) {
        Theater theatre = activeTheatre(theatreId);
        double revenue = bookingRepository.sumRevenueByTheaterIdAndPaymentStatus(theatreId, PaymentStatus.PAID);
        return new TheatreDashboardResponse(theatre.getId(), theatre.getName(),
                theatre.getCity() == null ? "" : theatre.getCity().getName(), theatre.getStatus().name(),
                safe(theatre.getTotalScreens()), safe(theatre.getSeatingCapacity()),
                screenRepository.countByTheaterId(theatreId),
                showRepository.countByScreen_Theater_IdAndShowDateGreaterThanEqual(theatreId, LocalDate.now()),
                bookingRepository.countByShow_Screen_Theater_Id(theatreId), revenue);
    }

    @Transactional(readOnly = true)
    public List<Screen> screens(Long theatreId) {
        activeTheatre(theatreId);
        return screenRepository.findByTheaterId(theatreId);
    }

    @Transactional
    public Screen addScreen(Long theatreId, ScreenRequest request) {
        Theater theatre = activeTheatre(theatreId);
        if (request == null || request.getName() == null || request.getName().isBlank()
                || request.getTotalSeats() == null || request.getTotalSeats() < 1 || request.getTotalSeats() > 400)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide a screen name and 1 to 400 seats.");
        validateSeatLayoutJson(request.getSeatLayoutJson());
        if (hasLayout(request.getSeatLayoutJson()) && configuredSeatCount(request.getSeatLayoutJson()) != request.getTotalSeats())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Seat count must match the rows and seats per row in the layout.");
        long existingScreens = screenRepository.countByTheaterId(theatreId);
        if (theatre.getTotalScreens() == null || existingScreens >= theatre.getTotalScreens())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Your registered screen limit has been reached.");
        long currentCapacity = screenRepository.sumSeatsByTheaterId(theatreId);
        if (currentCapacity + request.getTotalSeats() > safe(theatre.getSeatingCapacity()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This screen would exceed your registered total seating capacity.");

        Screen screen = screenService.addScreen(new ScreenRequest(request.getName().trim(),
                request.getTotalSeats(), theatreId, request.getSeatLayoutJson()));
        List<Seat> seats = createSeats(screen, request.getTotalSeats(), request.getSeatLayoutJson());
        seatRepository.saveAll(seats);
        return screen;
    }

    @Transactional
    public Screen updateScreen(Long theatreId, Long screenId, ScreenRequest request) {
        activeTheatre(theatreId);
        Screen screen = screenRepository.findById(screenId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Screen not found."));
        if (screen.getTheater() == null || !theatreId.equals(screen.getTheater().getId()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only update your theatre's screens.");
        if (request == null || request.getName() == null || request.getName().isBlank())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide a screen name.");
        validateSeatLayoutJson(request.getSeatLayoutJson());
        if (request.getTotalSeats() != null && !request.getTotalSeats().equals(screen.getTotalSeats()))
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Seat capacity cannot be changed after a screen is created.");
        if (hasLayout(request.getSeatLayoutJson()) && configuredSeatCount(request.getSeatLayoutJson()) != screen.getTotalSeats())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Seat count must match the rows and seats per row in the layout.");
        if (hasLayout(request.getSeatLayoutJson()) && !sameSeatCodes(screenId, request.getSeatLayoutJson()))
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "An existing screen's seat rows and numbers cannot be changed after shows are created.");
        screen.setName(request.getName().trim());
        screen.setSeatLayoutJson(request.getSeatLayoutJson());
        return screenRepository.save(screen);
    }

    private void validateSeatLayoutJson(String json) {
        if (json == null || json.isBlank()) return;
        if (json.length() > 20000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seat layout configuration is too large.");
        try {
            com.fasterxml.jackson.databind.JsonNode root = new com.fasterxml.jackson.databind.ObjectMapper().readTree(json);
            if (!root.isObject() || !root.path("tiers").isArray()) throw new IllegalArgumentException();
            java.util.Set<String> tierIds = new java.util.HashSet<>();
            java.util.Set<String> rows = new java.util.HashSet<>();
            int configuredSeatCount = 0;
            for (com.fasterxml.jackson.databind.JsonNode tier : root.path("tiers")) {
                int tierMin = Math.max(1, tier.path("minSeats").asInt(1));
                int tierMax = tier.path("maxSeats").asInt(10);
                if (tier.path("tierId").asText().isBlank() || tier.path("name").asText().isBlank()
                        || !tier.path("price").isNumber() || tier.path("price").asDouble() < 0
                        || !tier.path("rows").isArray() || tier.path("rows").isEmpty()
                        || !tier.path("seatsPerRow").canConvertToInt() || tier.path("seatsPerRow").asInt() < 1 || tier.path("seatsPerRow").asInt() > 30
                        || tierMin > tierMax || tierMax > 10
                        || !tierIds.add(tier.path("tierId").asText())) throw new IllegalArgumentException();
                configuredSeatCount += tier.path("rows").size() * tier.path("seatsPerRow").asInt();
                for (com.fasterxml.jackson.databind.JsonNode row : tier.path("rows")) {
                    String rowName = row.asText().trim().toUpperCase(java.util.Locale.ROOT);
                    if (rowName.isBlank() || !rows.add(rowName)) throw new IllegalArgumentException();
                }
            }
            if (configuredSeatCount < 1 || configuredSeatCount > 400) throw new IllegalArgumentException();
            com.fasterxml.jackson.databind.JsonNode rules = root.path("bookingRules");
            int maxPerBooking = rules.path("maxSeatsPerBooking").asInt(10);
            int minPerBooking = rules.path("minSeatsRequired").asInt(1);
            int holdSeconds = rules.path("seatHoldTimeoutSeconds").asInt(600);
            if (maxPerBooking < 1 || maxPerBooking > 10 || minPerBooking < 1 || minPerBooking > maxPerBooking
                    || holdSeconds < 60 || holdSeconds > 1800) throw new IllegalArgumentException();
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Seat layout must be valid JSON with unique tiers, row names, prices, and valid booking rules.");
        }
    }

    private boolean hasLayout(String json) { return json != null && !json.isBlank(); }

    private int configuredSeatCount(String json) {
        try {
            var root = new com.fasterxml.jackson.databind.ObjectMapper().readTree(json);
            int count = 0;
            for (var tier : root.path("tiers")) count += tier.path("rows").size() * tier.path("seatsPerRow").asInt();
            return count;
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid seat layout.");
        }
    }

    private boolean sameSeatCodes(Long screenId, String json) {
        try {
            var root = new com.fasterxml.jackson.databind.ObjectMapper().readTree(json);
            java.util.Set<String> configured = new java.util.HashSet<>();
            for (var tier : root.path("tiers")) {
                int seatsPerRow = tier.path("seatsPerRow").asInt();
                for (var rowNode : tier.path("rows")) {
                    String row = rowNode.asText().trim().toUpperCase(java.util.Locale.ROOT);
                    for (int column = 1; column <= seatsPerRow; column++) configured.add(row + column);
                }
            }
            java.util.Set<String> existing = seatRepository.findByScreenId(screenId).stream()
                    .map(Seat::getSeatNumber).map(value -> value.toUpperCase(java.util.Locale.ROOT))
                    .collect(java.util.stream.Collectors.toSet());
            return configured.equals(existing);
        } catch (Exception exception) {
            return false;
        }
    }

    private List<Seat> createSeats(Screen screen, int totalSeats, String layoutJson) {
        List<Seat> seats = new ArrayList<>(totalSeats);
        if (layoutJson == null || layoutJson.isBlank()) {
            for (int i = 0; i < totalSeats; i++) {
                String row = rowLabel(i / 10);
                int number = (i % 10) + 1;
                seats.add(Seat.builder().screen(screen).row(row).col(number)
                        .seatNumber(row + number).seatType(SeatType.REGULAR).build());
            }
            return seats;
        }
        try {
            var root = new com.fasterxml.jackson.databind.ObjectMapper().readTree(layoutJson);
            for (var tier : root.path("tiers")) {
                int seatsPerRow = tier.path("seatsPerRow").asInt();
                for (var configuredRow : tier.path("rows")) {
                    String row = configuredRow.asText().trim().toUpperCase(java.util.Locale.ROOT);
                    for (int column = 1; column <= seatsPerRow; column++)
                        seats.add(Seat.builder().screen(screen).row(row).col(column)
                                .seatNumber(row + column).seatType(SeatType.REGULAR).build());
                }
            }
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not create seats from this layout.");
        }
        if (seats.size() != totalSeats)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Seat count must match the rows and seats per row in the layout.");
        return seats;
    }

    @Transactional(readOnly = true)
    public List<TheatreBookingResponse> bookings(Long theatreId) {
        activeTheatre(theatreId);
        return bookingRepository.findByShow_Screen_Theater_IdOrderByBookedAtDesc(theatreId).stream()
                .map(booking -> new TheatreBookingResponse(booking.getId(),
                        booking.getUser() == null ? "" : booking.getUser().getName(),
                        booking.getUser() == null ? "" : booking.getUser().getEmail(),
                        booking.getShow().getMovie().getTitle(), booking.getShow().getScreen().getName(),
                        booking.getShow().getShowDate(), booking.getShow().getStartTime(),
                        booking.getSeats().stream().map(Seat::getSeatNumber).sorted().toList(),
                        booking.getStatus() == null ? "" : booking.getStatus().name(),
                        booking.getPaymentStatus() == null ? "" : booking.getPaymentStatus().name(),
                        booking.getTotalPrice(), booking.getBookedAt()))
                .toList();
    }

    private Theater activeTheatre(Long id) {
        Theater theatre = theaterRepository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Theatre not found."));
        if (theatre.getStatus() != TheaterStatus.ACTIVE || theatre.getCity() == null || !theatre.getCity().isActive())
            throw new ResponseStatusException(HttpStatus.LOCKED, "This theatre is not active.");
        return theatre;
    }

    private int safe(Integer value) { return value == null ? 0 : value; }

    private String rowLabel(int index) {
        StringBuilder label = new StringBuilder();
        for (int n = index + 1; n > 0; n = (n - 1) / 26)
            label.insert(0, (char) ('A' + ((n - 1) % 26)));
        return label.toString();
    }
}
