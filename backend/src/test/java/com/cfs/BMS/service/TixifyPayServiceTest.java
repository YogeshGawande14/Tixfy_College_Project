package com.cfs.BMS.service;

import com.cfs.BMS.entity.Booking;
import com.cfs.BMS.entity.Seat;
import com.cfs.BMS.entity.Show;
import com.cfs.BMS.entity.TixifyPayment;
import com.cfs.BMS.entity.User;
import com.cfs.BMS.enums.BookingStatus;
import com.cfs.BMS.enums.PaymentStatus;
import com.cfs.BMS.repository.BookingRepository;
import com.cfs.BMS.repository.SeatRepository;
import com.cfs.BMS.repository.TixifyPaymentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TixifyPayServiceTest {
    @Mock BookingRepository bookingRepository;
    @Mock TixifyPaymentRepository paymentRepository;
    @Mock SeatRepository seatRepository;
    @Mock SeatLayoutPolicyService seatLayoutPolicyService;

    private TixifyPayService service;
    private Booking booking;

    @BeforeEach
    void setUp() {
        service = new TixifyPayService(bookingRepository, paymentRepository, seatRepository, seatLayoutPolicyService);
        User user = new User();
        user.setId(7L);
        Show show = new Show();
        show.setScreen(null);
        booking = Booking.builder().id(42L).user(user).show(show).seats(List.of(Seat.builder().id(9L).build()))
                .totalPrice(201.0).status(BookingStatus.PENDING).paymentStatus(PaymentStatus.PENDING)
                .bookedAt(LocalDateTime.now()).build();
        when(bookingRepository.findByIdForUpdate(42L)).thenReturn(Optional.of(booking));
    }

    @Test
    void confirmsUsingDatabaseAmountAndWritesTixifyPayRecord() {
        when(paymentRepository.findByBookingIdForUpdate(42L)).thenReturn(Optional.empty());
        when(seatLayoutPolicyService.holdTimeoutSeconds(null)).thenReturn(600);
        when(bookingRepository.countConflictingOccupiedSeats(eq(null), eq(42L), anyList(), any())).thenReturn(0L);
        when(paymentRepository.saveAndFlush(any(TixifyPayment.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.confirm(42L, 7L);

        assertEquals("TIXIFY_PAY", response.paymentMode());
        assertEquals("SUCCESS", response.status());
        assertEquals("201.0", response.amount().toPlainString());
        assertEquals(BookingStatus.CONFIRMED, booking.getStatus());
        assertEquals(PaymentStatus.PAID, booking.getPaymentStatus());
        verify(paymentRepository).saveAndFlush(argThat(payment ->
                payment.getTxnid().startsWith("TIXPAY-") && payment.getAmount().doubleValue() == 201.0));
    }

    @Test
    void returnsExistingSuccessfulPaymentIdempotently() {
        TixifyPayment existing = new TixifyPayment();
        existing.setBookingId(42L);
        existing.setTxnid("TIXPAY-existing");
        existing.setAmount(java.math.BigDecimal.valueOf(201));
        existing.setStatus("SUCCESS");
        when(paymentRepository.findByBookingIdForUpdate(42L)).thenReturn(Optional.of(existing));

        var response = service.confirm(42L, 7L);

        assertEquals("TIXPAY-existing", response.txnid());
        verify(paymentRepository, never()).saveAndFlush(any());
        verify(bookingRepository, never()).countConflictingOccupiedSeats(any(), any(), anyList(), any());
    }

    @Test
    void doesNotConfirmAnotherUsersBooking() {
        assertThrows(ResponseStatusException.class, () -> service.confirm(42L, 8L));
        verify(paymentRepository, never()).saveAndFlush(any());
    }
}
