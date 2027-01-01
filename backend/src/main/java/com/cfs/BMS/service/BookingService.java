package com.cfs.BMS.service;


import com.cfs.BMS.dto.BookingReceiptResponse;
import com.cfs.BMS.dto.BookingCreatedResponse;
import com.cfs.BMS.dto.BookingEmailResponse;
import com.cfs.BMS.dto.BookingRequest;
import com.cfs.BMS.entity.*;
import com.cfs.BMS.enums.BookingStatus;
import com.cfs.BMS.enums.PaymentStatus;
import com.cfs.BMS.repository.BookingRepository;
import com.cfs.BMS.repository.SeatRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;
import java.util.HashSet;
import java.time.LocalDateTime;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.Base64;

@Service
@RequiredArgsConstructor
public class BookingService {
    private static final SecureRandom TOKEN_RANDOM = new SecureRandom();

    private final BookingRepository bookingRepository;
    private final SeatRepository seatRepository;
    private final UserService userService;
    private final ShowService showService;
    private final ObjectProvider<BookingConfirmationEmailService> emailServiceProvider;
    private final SeatLayoutPolicyService seatLayoutPolicyService;

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BookingCreatedResponse createBooking(BookingRequest request) {
        if (request == null || request.getUserId() == null || request.getShowId() == null
                || request.getSeatIds() == null || request.getSeatIds().isEmpty()
                || request.getSeatIds().size() > 10 || request.getSeatIds().stream().anyMatch(id -> id == null)
                || new HashSet<>(request.getSeatIds()).size() != request.getSeatIds().size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Select 1 to 10 different seats and provide a user and show");
        }

        List<Long> seatIds = request.getSeatIds().stream().sorted().toList();
        User user = userService.getUserById(request.getUserId());
        Show show = showService.getShowById(request.getShowId());
        List<Seat> seats = seatRepository.findAllByIdsForUpdate(seatIds);
        if (seats.size() != seatIds.size() || seats.stream().anyMatch(seat -> seat.getScreen() == null
                || !seat.getScreen().getId().equals(show.getScreen().getId()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "All selected seats must exist and belong to this show's screen");
        }
        List<Long> occupied = bookingRepository.findOccupiedSeatIdsByShowId(show.getId(),
                LocalDateTime.now().minusSeconds(seatLayoutPolicyService.holdTimeoutSeconds(show.getScreen())));
        if (seatIds.stream().anyMatch(occupied::contains)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "One or more selected seats are no longer available. Refresh the seat map.");
        }
        Set<String> blocked = seatLayoutPolicyService.blockedSeatCodes(show.getScreen());
        if (seats.stream().anyMatch(seat -> blocked.contains(seat.getSeatNumber().toUpperCase(java.util.Locale.ROOT)))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "One or more selected seats are blocked by the theatre.");
        }
        seatLayoutPolicyService.validateNoSingleSeatGap(show.getScreen(),
                seatRepository.findByScreenId(show.getScreen().getId()), seats,
                seatRepository.findAllById(occupied));
        if (show.getTicketPrice() == null || show.getTicketPrice() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This show has no valid ticket price");
        }

        BigDecimal total = seatLayoutPolicyService.validateAndPrice(show.getScreen(), show.getPromoSeatNumber(), seats, show.getTicketPrice());
        try {
            total.movePointRight(2).longValueExact();
        } catch (ArithmeticException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Ticket price must have at most two decimal places");
        }
        if (total.signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid booking amount");
        }

        String smsPhone = user.isPhoneVerified() ? IndianPhoneNumber.normalize(user.getPhone()) : null;
        Booking booking = bookingRepository.save(Booking.builder().user(user).show(show).seats(seats)
                .smsPhone(smsPhone).totalPrice(total.doubleValue()).status(BookingStatus.PENDING)
                .paymentStatus(PaymentStatus.PENDING).build());
        return new BookingCreatedResponse(booking.getId());
    }
    public Booking getBookingById(Long id)
    {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."));

    }

    @Transactional(readOnly = true)
    public Booking getBookingByIdForUser(Long bookingId, Long userId) {
        Booking booking = getBookingById(bookingId);
        requireOwner(booking, userId);
        return booking;
    }

    @Transactional
    public BookingReceiptResponse getReceipt(Long bookingId, Long userId) {
        Booking booking = getBookingById(bookingId);
        if (booking.getUser() == null || !booking.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This receipt does not belong to the signed-in user");
        }

        Show show = booking.getShow();
        if (booking.getStatus() == BookingStatus.CONFIRMED && booking.getPaymentStatus() == PaymentStatus.PAID
                && booking.getTicketToken() == null) {
            booking.setTicketToken(newTicketToken());
            bookingRepository.save(booking);
        }
        Screen screen = show.getScreen();
        Theater theater = screen.getTheater();
        return new BookingReceiptResponse(
                booking.getId(),
                "TIX-" + String.format("%06d", booking.getId()),
                booking.getUser().getName(),
                show.getMovie().getTitle(),
                theater.getName(),
                theater.getCity() == null ? "" : theater.getCity().getName(),
                screen.getName(),
                show.getShowDate(),
                show.getStartTime(),
                show.getEndTime(),
                booking.getSeats().stream().map(Seat::getSeatNumber).toList(),
                booking.getTotalPrice(),
                booking.getStatus() == null ? "CONFIRMED" : booking.getStatus().name(),
                booking.getBookedAt(), booking.getTicketToken(), booking.getTicketUsedAt()
        );
    }

    public static String newTicketToken() {
        byte[] token = new byte[32];
        TOKEN_RANDOM.nextBytes(token);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(token);
    }

    @Transactional
    public BookingEmailResponse sendConfirmationEmail(Long bookingId, Long userId, String customMessage) {
        Booking booking = getBookingById(bookingId);
        if (booking.getUser() == null || !booking.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This booking does not belong to the signed-in user");
        }
        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only confirmed bookings can be emailed");
        }
        if (customMessage != null && customMessage.length() > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Custom email message must be 1000 characters or fewer");
        }

        BookingConfirmationEmailService emailService = emailServiceProvider.getIfAvailable();
        if (emailService == null) {
            return new BookingEmailResponse(false, "Ticket email is temporarily unavailable. Please try again later.");
        }
        if (!emailService.isConfigured()) {
            return new BookingEmailResponse(false,
                    "Ticket email is not configured. Set MAIL_USERNAME and MAIL_PASSWORD in the IntelliJ Tixify Backend run configuration.");
        }
        boolean emailSent = emailService.sendConfirmation(booking, customMessage);
        return new BookingEmailResponse(emailSent, emailSent ? "Ticket email sent." :
                "Could not send your ticket email right now. Please try again shortly.");
    }

    public List<Booking> getBookingByUser(Long userId)
    {
        return bookingRepository.findByUserIdOrderByBookedAtDesc(userId);
    }

    @Transactional
    public Booking cancelBookingForUser(Long bookingId, Long userId) {
        Booking booking = getBookingById(bookingId);
        requireOwner(booking, userId);
        return cancelbooking(bookingId);
    }

    private void requireOwner(Booking booking, Long userId) {
        if (booking.getUser() == null || userId == null || !booking.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found");
        }
    }

    @Transactional
    public Booking cancelbooking(Long bookingid)
    {
        Booking booking=getBookingById(bookingid);
        if (booking.getPaymentStatus() == PaymentStatus.PAID) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This booking has been paid. Refund handling is not available in the current Tixify version.");
        }
        if (booking.getPaymentStatus() == PaymentStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A payment is pending for this booking. Its configured seat hold must expire first.");
        }
        booking.setStatus(BookingStatus.CANCELLED);
        return bookingRepository.save(booking);
    }

    public List<Seat> getAvailableSeats(Long showId)
    {
        Show show=showService.getShowById(showId);
        List<Seat> allSeats=seatRepository.findByScreenId(show.getScreen().getId());
        List<Long> bookingSeatIds=bookingRepository.findOccupiedSeatIdsByShowId(
                showId, java.time.LocalDateTime.now().minusSeconds(
                        seatLayoutPolicyService.holdTimeoutSeconds(show.getScreen())));
        Set<String> blocked = seatLayoutPolicyService.blockedSeatCodes(show.getScreen());
        return allSeats.stream()
                .filter(seat -> !bookingSeatIds.contains(seat.getId())
                        && !blocked.contains(seat.getSeatNumber().toUpperCase(java.util.Locale.ROOT)))
                .toList();
    }
}
