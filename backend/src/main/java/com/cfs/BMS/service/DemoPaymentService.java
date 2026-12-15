package com.cfs.BMS.service;

import com.cfs.BMS.dto.DemoPaymentCompleteRequest;
import com.cfs.BMS.dto.DemoPaymentCompleteResponse;
import com.cfs.BMS.dto.DemoPaymentCreateRequest;
import com.cfs.BMS.dto.DemoPaymentSessionResponse;
import com.cfs.BMS.entity.Booking;
import com.cfs.BMS.entity.DemoPaymentAttempt;
import com.cfs.BMS.entity.DemoPaymentStatus;
import com.cfs.BMS.entity.Seat;
import com.cfs.BMS.entity.Show;
import com.cfs.BMS.enums.BookingStatus;
import com.cfs.BMS.enums.PaymentStatus;
import com.cfs.BMS.repository.BookingRepository;
import com.cfs.BMS.repository.DemoPaymentAttemptRepository;
import com.cfs.BMS.repository.SeatRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DemoPaymentService {
    private static final Logger log = LoggerFactory.getLogger(DemoPaymentService.class);
    private static final int MAX_SEATS = 10;

    private final BookingRepository bookingRepository;
    private final DemoPaymentAttemptRepository attemptRepository;
    private final SeatRepository seatRepository;
    private final UserService userService;
    private final ShowService showService;
    private final SeatLayoutPolicyService seatLayoutPolicyService;

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public DemoPaymentSessionResponse create(DemoPaymentCreateRequest request) {
        if (request == null || request.userId() == null || request.showId() == null
                || request.seatIds() == null || request.seatIds().isEmpty()
                || request.seatIds().size() > MAX_SEATS || request.seatIds().stream().anyMatch(id -> id == null)
                || new HashSet<>(request.seatIds()).size() != request.seatIds().size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Choose 1 to 10 different seats, then try the demo checkout again.");
        }

        List<Long> seatIds = request.seatIds().stream().sorted().toList();
        var user = userService.getUserById(request.userId());
        if (!user.isEmailVerified() && !user.isPhoneVerified()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Verify your email or mobile number once before booking.");
        }
        Show show = showService.getShowById(request.showId());
        List<Seat> seats = seatRepository.findAllByIdsForUpdate(seatIds);
        if (seats.size() != seatIds.size() || seats.stream().anyMatch(seat -> seat.getScreen() == null
                || !seat.getScreen().getId().equals(show.getScreen().getId()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Selected seats must belong to this show's screen.");
        }
        int holdSeconds = seatLayoutPolicyService.holdTimeoutSeconds(show.getScreen());
        List<Long> occupied = bookingRepository.findOccupiedSeatIdsByShowId(show.getId(),
                LocalDateTime.now().minusSeconds(holdSeconds));
        if (seatIds.stream().anyMatch(occupied::contains)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "One or more seats are unavailable now. Refresh the seat map.");
        }
        var blocked = seatLayoutPolicyService.blockedSeatCodes(show.getScreen());
        if (seats.stream().anyMatch(seat -> blocked.contains(seat.getSeatNumber().toUpperCase(java.util.Locale.ROOT))))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "One or more selected seats are blocked by the theatre.");
        seatLayoutPolicyService.validateNoSingleSeatGap(show.getScreen(), seatRepository.findByScreenId(show.getScreen().getId()),
                seats, seatRepository.findAllById(occupied));
        if (show.getTicketPrice() == null || show.getTicketPrice() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This show has no valid ticket price.");
        }

        BigDecimal total = seatLayoutPolicyService.validateAndPrice(show.getScreen(), seats, show.getTicketPrice());
        long amountPaise;
        try {
            amountPaise = total.movePointRight(2).longValueExact();
        } catch (ArithmeticException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ticket price must have at most two decimals.");
        }
        if (amountPaise <= 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid booking amount.");

        Booking booking;
        try {
            booking = bookingRepository.saveAndFlush(Booking.builder().user(user).show(show).seats(seats)
                    .totalPrice(total.doubleValue()).status(BookingStatus.PENDING)
                    .paymentStatus(PaymentStatus.PENDING).build());
        } catch (DataAccessException exception) {
            log.error("Demo checkout could not save the pending booking", exception);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "We could not start the demo checkout. Refresh the seats and try again.", exception);
        }
        DemoPaymentAttempt attempt = new DemoPaymentAttempt();
        attempt.setBookingId(booking.getId());
        attempt.setAmountPaise(amountPaise);
        attempt.setPaymentReference("DEMO-" + UUID.randomUUID());
        attempt.setStatus(DemoPaymentStatus.PENDING);
        try {
            attemptRepository.saveAndFlush(attempt);
        } catch (DataAccessException exception) {
            log.error("Demo checkout could not save the payment attempt", exception);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "The booking was created, but the demo payment session could not be saved. Check the backend Run output.", exception);
        }
        return new DemoPaymentSessionResponse(booking.getId(), attempt.getPaymentReference(), amountPaise,
                "INR", DemoPaymentStatus.PENDING.name(), true);
    }

    @Transactional
    public DemoPaymentCompleteResponse complete(DemoPaymentCompleteRequest request, Long userId) {
        if (request == null || request.bookingId() == null || blank(request.paymentReference())
                || blank(request.outcome())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Demo payment reference is required.");
        }
        DemoPaymentAttempt attempt = attemptRepository.findByPaymentReference(request.paymentReference())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Demo payment was not found."));
        if (!attempt.getBookingId().equals(request.bookingId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Demo payment does not match this booking.");
        }
        if (attempt.getStatus() != DemoPaymentStatus.PENDING) {
            if (attempt.getStatus() == DemoPaymentStatus.SUCCESS && "SUCCESS".equals(request.outcome())) {
                return new DemoPaymentCompleteResponse(attempt.getBookingId(), PaymentStatus.PAID.name(), true);
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This demo payment session has already finished.");
        }
        Booking holdBooking = bookingRepository.findById(attempt.getBookingId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking was not found."));
        if (attempt.getCreatedAt().isBefore(LocalDateTime.now().minusSeconds(
                seatLayoutPolicyService.holdTimeoutSeconds(holdBooking.getShow().getScreen())))) {
            attempt.setStatus(DemoPaymentStatus.CANCELLED);
            attemptRepository.save(attempt);
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Demo session expired. Select the seats again.");
        }
        if (!List.of("SUCCESS", "FAILED", "CANCELLED").contains(request.outcome())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a valid demo outcome.");
        }

        Booking booking = bookingRepository.findByIdAndUserId(attempt.getBookingId(), userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking was not found."));
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking is no longer pending.");
        }
        DemoPaymentStatus outcome = DemoPaymentStatus.valueOf(request.outcome());
        attempt.setStatus(outcome);
        if (outcome == DemoPaymentStatus.SUCCESS) {
            booking.setPaymentStatus(PaymentStatus.PAID);
            booking.setStatus(BookingStatus.CONFIRMED);
            if (booking.getTicketToken() == null) booking.setTicketToken(BookingService.newTicketToken());
        } else {
            booking.setPaymentStatus(PaymentStatus.FAILED);
            booking.setStatus(BookingStatus.CANCELLED);
        }
        bookingRepository.save(booking);
        attemptRepository.save(attempt);
        return new DemoPaymentCompleteResponse(booking.getId(), booking.getPaymentStatus().name(), true);
    }

    private boolean blank(String value) { return value == null || value.isBlank(); }
}
