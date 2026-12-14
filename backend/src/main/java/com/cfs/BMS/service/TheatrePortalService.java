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
        long existingScreens = screenRepository.countByTheaterId(theatreId);
        if (theatre.getTotalScreens() == null || existingScreens >= theatre.getTotalScreens())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Your registered screen limit has been reached.");
        long currentCapacity = screenRepository.sumSeatsByTheaterId(theatreId);
        if (currentCapacity + request.getTotalSeats() > safe(theatre.getSeatingCapacity()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This screen would exceed your registered total seating capacity.");

        Screen screen = screenService.addScreen(new ScreenRequest(request.getName().trim(),
                request.getTotalSeats(), theatreId));
        List<Seat> seats = new ArrayList<>(request.getTotalSeats());
        for (int i = 0; i < request.getTotalSeats(); i++) {
            String row = rowLabel(i / 10);
            int number = (i % 10) + 1;
            seats.add(Seat.builder().screen(screen).row(row).col(number)
                    .seatNumber(row + number).seatType(SeatType.REGULAR).build());
        }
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
        if (request.getTotalSeats() != null && !request.getTotalSeats().equals(screen.getTotalSeats()))
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Seat capacity cannot be changed after a screen is created.");
        screen.setName(request.getName().trim());
        return screenRepository.save(screen);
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
        if (theatre.getStatus() != TheaterStatus.ACTIVE)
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
