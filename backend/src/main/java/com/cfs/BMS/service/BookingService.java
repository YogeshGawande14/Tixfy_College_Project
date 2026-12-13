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

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final SeatRepository seatRepository;
    private final UserService userService;
    private final ShowService showService;
    private final ObjectProvider<BookingConfirmationEmailService> emailServiceProvider;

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
    public BookingReceiptResponse getReceipt(Long bookingId, Long userId) {
        Booking booking = getBookingById(bookingId);
        if (booking.getUser() == null || !booking.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This receipt does not belong to the signed-in user");
        }

        Show show = booking.getShow();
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
                booking.getBookedAt()
        );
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
        boolean emailSent = emailService != null && emailService.sendConfirmation(booking, customMessage);
        return new BookingEmailResponse(emailSent);
    }

    public List<Booking> getBookingByUser(Long userId)
    {
        return bookingRepository.findByUserId(userId);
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
                    "A payment is pending for this booking. The seat hold expires after 10 minutes.");
        }
        booking.setStatus(BookingStatus.CANCELLED);
        return bookingRepository.save(booking);
    }

    public List<Seat> getAvailableSeats(Long showId)
    {
        Show show=showService.getShowById(showId);
        List<Seat> allSeats=seatRepository.findByScreenId(show.getScreen().getId());
        List<Long> bookingSeatIds=bookingRepository.findOccupiedSeatIdsByShowId(
                showId, java.time.LocalDateTime.now().minusMinutes(10));
        return allSeats.stream()
                .filter(seat -> !bookingSeatIds.contains(seat.getId()))
                .toList();
    }
}
