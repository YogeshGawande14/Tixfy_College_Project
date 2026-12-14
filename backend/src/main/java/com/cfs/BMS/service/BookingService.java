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
        throw new ResponseStatusException(HttpStatus.GONE,
                "Direct booking is disabled. Use the Razorpay payment checkout to confirm a booking.");
    }
    public Booking getBookingById(Long id)
    {
        return bookingRepository.findById(id)
                .orElseThrow(()->new RuntimeException("Booking not found with id: "+id));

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
            return new BookingEmailResponse(false, "Email delivery is disabled. Enable it in the backend configuration and restart the application.");
        }
        if (!emailService.isConfigured()) {
            return new BookingEmailResponse(false,
                    "Email credentials are missing. Set MAIL_USERNAME and MAIL_PASSWORD in the IntelliJ backend run configuration, then restart the backend.");
        }
        boolean emailSent = emailService.sendConfirmation(booking, customMessage);
        return new BookingEmailResponse(emailSent, emailSent ? "Ticket email sent." :
                "The mail server rejected the send request. Check the Gmail App Password, sender address, and network connection.");
    }

    public List<Booking> getBookingByUser(Long userId)
    {
        return bookingRepository.findByUserId(userId);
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
