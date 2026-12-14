package com.cfs.BMS.service;

import com.cfs.BMS.dto.TicketVerificationResponse;
import com.cfs.BMS.entity.Booking;
import com.cfs.BMS.enums.BookingStatus;
import com.cfs.BMS.enums.PaymentStatus;
import com.cfs.BMS.repository.BookingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class TicketVerificationService {
    private final BookingRepository bookingRepository;

    @Transactional
    public TicketVerificationResponse admit(String token, Long theatreId) {
        if (token == null || token.length() < 40 || token.length() > 64)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Scan a valid Tixify ticket QR code.");
        Booking booking = bookingRepository.findByTicketTokenForUpdate(token)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ticket QR code is not recognized."));
        if (booking.getShow().getScreen().getTheater().getId().longValue() != theatreId.longValue())
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This ticket is for a different theatre.");
        if (booking.getStatus() != BookingStatus.CONFIRMED || booking.getPaymentStatus() != PaymentStatus.PAID)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking is not a valid paid ticket.");
        if (!booking.getShow().getShowDate().equals(LocalDate.now()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This ticket is not valid for entry today.");
        if (booking.getTicketUsedAt() != null)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ticket already used at " + booking.getTicketUsedAt());

        booking.setTicketUsedAt(java.time.LocalDateTime.now());
        bookingRepository.save(booking);
        return new TicketVerificationResponse(true, "Entry approved", "TIX-" + String.format("%06d", booking.getId()),
                booking.getShow().getMovie().getTitle(), booking.getShow().getScreen().getTheater().getName(),
                booking.getShow().getShowDate().toString(), booking.getShow().getStartTime().toString(),
                booking.getSeats().stream().map(seat -> seat.getSeatNumber()).sorted().toList(), booking.getTicketUsedAt());
    }
}
