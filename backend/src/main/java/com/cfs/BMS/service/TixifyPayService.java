package com.cfs.BMS.service;

import com.cfs.BMS.dto.TixifyPayConfirmResponse;
import com.cfs.BMS.entity.Booking;
import com.cfs.BMS.entity.TixifyPayment;
import com.cfs.BMS.enums.BookingStatus;
import com.cfs.BMS.enums.PaymentStatus;
import com.cfs.BMS.repository.BookingRepository;
import com.cfs.BMS.repository.SeatRepository;
import com.cfs.BMS.repository.TixifyPaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TixifyPayService {
    private final BookingRepository bookingRepository;
    private final TixifyPaymentRepository paymentRepository;
    private final SeatRepository seatRepository;
    private final SeatLayoutPolicyService seatLayoutPolicyService;

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public TixifyPayConfirmResponse confirm(Long bookingId, Long userId) {
        if (bookingId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Booking is required.");
        }
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."));
        if (booking.getUser() == null || !booking.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found.");
        }
        TixifyPayment existing = paymentRepository.findByBookingIdForUpdate(bookingId).orElse(null);
        if (existing != null && "SUCCESS".equals(existing.getStatus())) return response(booking, existing);
        if (booking.getStatus() != BookingStatus.PENDING || booking.getPaymentStatus() != PaymentStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking is no longer awaiting payment.");
        }
        int holdSeconds = seatLayoutPolicyService.holdTimeoutSeconds(booking.getShow().getScreen());
        if (booking.getBookedAt() == null || booking.getBookedAt().isBefore(LocalDateTime.now().minusSeconds(holdSeconds))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Seat hold expired. Select the seats again.");
        }
        List<Long> seatIds = booking.getSeats().stream().map(seat -> seat.getId()).sorted().toList();
        if (seatIds.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT, "Booking has no seats.");
        seatRepository.findAllByIdsForUpdate(seatIds);
        long conflicts = bookingRepository.countConflictingOccupiedSeats(booking.getShow().getId(), bookingId,
                seatIds, LocalDateTime.now().minusSeconds(holdSeconds));
        if (conflicts > 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "A selected seat is no longer available.");
        if (booking.getTotalPrice() == null || booking.getTotalPrice() <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Booking has an invalid amount.");
        }

        TixifyPayment payment = new TixifyPayment();
        payment.setBookingId(bookingId);
        payment.setTxnid("TIXPAY-" + UUID.randomUUID());
        payment.setAmount(java.math.BigDecimal.valueOf(booking.getTotalPrice()));
        payment = paymentRepository.saveAndFlush(payment);

        booking.setPaymentStatus(PaymentStatus.PAID);
        booking.setStatus(BookingStatus.CONFIRMED);
        if (booking.getTicketToken() == null) booking.setTicketToken(BookingService.newTicketToken());
        bookingRepository.save(booking);
        return response(booking, payment);
    }

    private TixifyPayConfirmResponse response(Booking booking, TixifyPayment payment) {
        return new TixifyPayConfirmResponse(booking.getId(), payment.getTxnid(), payment.getAmount(),
                payment.getPaymentMode(), payment.getStatus(), true);
    }
}
