package com.cfs.BMS.service;

import com.cfs.BMS.dto.CreatePaymentOrderResponse;
import com.cfs.BMS.dto.RazorpayCancelRequest;
import com.cfs.BMS.dto.RazorpayConfirmRequest;
import com.cfs.BMS.dto.RazorpayPaymentResponse;
import com.cfs.BMS.entity.Booking;
import com.cfs.BMS.entity.RazorpayPayment;
import com.cfs.BMS.entity.Seat;
import com.cfs.BMS.enums.BookingStatus;
import com.cfs.BMS.enums.PaymentStatus;
import com.cfs.BMS.enums.RazorpayMode;
import com.cfs.BMS.enums.RazorpayPaymentStatus;
import com.cfs.BMS.event.BookingSmsRequested;
import com.cfs.BMS.repository.BookingRepository;
import com.cfs.BMS.repository.RazorpayPaymentRepository;
import com.razorpay.Order;
import com.razorpay.Payment;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import lombok.RequiredArgsConstructor;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class RazorpayCheckoutService {
    private static final String CURRENCY = "INR";

    private final BookingRepository bookingRepository;
    private final RazorpayPaymentRepository paymentRepository;
    private final SeatLayoutPolicyService seatLayoutPolicyService;
    private final ApplicationEventPublisher eventPublisher;

    @Value("${razorpay.mode:TEST}")
    private String configuredMode;

    @Value("${razorpay.key-id:}")
    private String keyId;

    @Value("${razorpay.key-secret:}")
    private String keySecret;

    @Transactional
    public CreatePaymentOrderResponse createOrder(Long bookingId, Long userId) {
        RazorpayMode mode = ensureConfigured();
        if (bookingId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Booking ID is required.");
        }
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."));
        requireOwner(booking, userId);
        ensurePendingAndNotExpired(booking);
        if (booking.getTotalPrice() == null || booking.getTotalPrice() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid booking amount.");
        }

        RazorpayPayment existing = paymentRepository.findByBookingIdForUpdate(bookingId).orElse(null);
        if (existing != null) {
            if (existing.getStatus() != RazorpayPaymentStatus.PENDING || existing.getMode() != mode) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "This payment cannot be reused. Select the seats again.");
            }
            return orderResponse(existing);
        }

        BigDecimal amount = BigDecimal.valueOf(booking.getTotalPrice());
        long amountPaise = toPaise(amount);
        amount = amount.setScale(2);
        try {
            JSONObject body = new JSONObject().put("amount", amountPaise).put("currency", CURRENCY)
                    .put("receipt", "TIX-" + bookingId);
            Order order = new RazorpayClient(keyId, keySecret).orders.create(body);
            String orderId = order.get("id");
            booking.setRazorpayOrderId(orderId);
            bookingRepository.save(booking);

            RazorpayPayment payment = new RazorpayPayment();
            payment.setRazorpayOrderId(orderId);
            payment.setAmount(amount);
            payment.setCurrency(CURRENCY);
            payment.setMode(mode);
            payment.setStatus(RazorpayPaymentStatus.PENDING);
            payment.setBookingId(bookingId);
            paymentRepository.save(payment);
            return new CreatePaymentOrderResponse(orderId, amountPaise, CURRENCY, keyId, bookingId);
        } catch (RazorpayException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Could not start checkout. Please try again shortly.", ex);
        }
    }

    @Transactional
    public RazorpayPaymentResponse confirm(RazorpayConfirmRequest request, Long userId) {
        ensureConfigured();
        if (request == null || request.bookingId() == null || blank(request.orderId()) || blank(request.paymentId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Booking and Razorpay payment details are required.");
        }
        Booking booking = bookingRepository.findByIdForUpdate(request.bookingId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."));
        requireOwner(booking, userId);
        RazorpayPayment paymentRecord = paymentRepository.findByBookingIdForUpdate(booking.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment was not found."));
        if (!request.orderId().equals(paymentRecord.getRazorpayOrderId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Razorpay order does not match this booking.");
        }
        if (paymentRecord.getStatus() == RazorpayPaymentStatus.SUCCESS) {
            if (request.paymentId().equals(paymentRecord.getRazorpayPaymentId())) {
                return paymentResponse(booking, paymentRecord, true);
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking has already been paid.");
        }
        if (paymentRecord.getStatus() == RazorpayPaymentStatus.FAILED) {
            return paymentResponse(booking, paymentRecord, false);
        }
        ensurePendingAndNotExpired(booking);

        try {
            Payment gatewayPayment = new RazorpayClient(keyId, keySecret).payments.fetch(request.paymentId());
            validateGatewayPayment(gatewayPayment, paymentRecord, request.orderId());
            String gatewayStatus = String.valueOf(gatewayPayment.get("status"));
            if ("failed".equalsIgnoreCase(gatewayStatus) && blank(request.signature())) {
                markFailed(booking, paymentRecord, request.paymentId());
                return paymentResponse(booking, paymentRecord, false);
            }
            if (!"captured".equalsIgnoreCase(gatewayStatus)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Payment is not captured yet. Enable automatic capture in Razorpay and retry.");
            }
            if (blank(request.signature())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay signature is required.");
            }
            JSONObject callback = new JSONObject().put("razorpay_order_id", request.orderId())
                    .put("razorpay_payment_id", request.paymentId())
                    .put("razorpay_signature", request.signature());
            if (!Utils.verifyPaymentSignature(callback, keySecret)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay signature is invalid.");
            }
        } catch (RazorpayException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Could not confirm payment status with Razorpay. Retry shortly.", ex);
        }

        paymentRecord.setRazorpayPaymentId(request.paymentId());
        paymentRecord.setStatus(RazorpayPaymentStatus.SUCCESS);
        booking.setRazorpayPaymentId(request.paymentId());
        booking.setRazorpaySignature(request.signature());
        booking.setPaymentStatus(PaymentStatus.PAID);
        booking.setStatus(BookingStatus.CONFIRMED);
        if (booking.getTicketToken() == null) booking.setTicketToken(BookingService.newTicketToken());
        paymentRepository.save(paymentRecord);
        bookingRepository.save(booking);
        publishBookingConfirmation(booking);
        return paymentResponse(booking, paymentRecord, true);
    }

    @Transactional
    public RazorpayPaymentResponse cancel(RazorpayCancelRequest request, Long userId) {
        ensureConfigured();
        if (request == null || request.bookingId() == null || blank(request.orderId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Booking and Razorpay order are required.");
        }
        Booking booking = bookingRepository.findByIdForUpdate(request.bookingId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."));
        requireOwner(booking, userId);
        RazorpayPayment payment = paymentRepository.findByBookingIdForUpdate(booking.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment was not found."));
        if (!request.orderId().equals(payment.getRazorpayOrderId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Razorpay order does not match this booking.");
        }
        if (payment.getStatus() == RazorpayPaymentStatus.SUCCESS) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A completed payment cannot be cancelled.");
        }
        if (payment.getStatus() == RazorpayPaymentStatus.PENDING) {
            markFailed(booking, payment, null);
        }
        return paymentResponse(booking, payment, false);
    }

    private RazorpayMode ensureConfigured() {
        RazorpayMode mode;
        try {
            mode = RazorpayMode.valueOf(configuredMode.trim().toUpperCase(Locale.ROOT));
        } catch (RuntimeException ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Razorpay mode must be TEST or LIVE.");
        }
        if (blank(keyId) || blank(keySecret)) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Checkout is unavailable. Configure the Razorpay key ID and secret.");
        }
        String requiredPrefix = mode == RazorpayMode.TEST ? "rzp_test_" : "rzp_live_";
        if (!keyId.startsWith(requiredPrefix)) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Razorpay mode does not match the configured key ID.");
        }
        return mode;
    }

    private void ensurePendingAndNotExpired(Booking booking) {
        if (booking.getStatus() != BookingStatus.PENDING || booking.getPaymentStatus() != PaymentStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking is no longer pending.");
        }
        LocalDateTime expiresAt = booking.getBookedAt().plusSeconds(
                seatLayoutPolicyService.holdTimeoutSeconds(booking.getShow().getScreen()));
        if (expiresAt.isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Seat hold expired. Select the seats again.");
        }
    }

    private void validateGatewayPayment(Payment gatewayPayment, RazorpayPayment payment, String orderId) {
        Object gatewayAmount = gatewayPayment.get("amount");
        if (!orderId.equals(gatewayPayment.get("order_id"))
                || !(gatewayAmount instanceof Number amount)
                || amount.longValue() != toPaise(payment.getAmount())
                || !payment.getCurrency().equals(gatewayPayment.get("currency"))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Payment details do not match the booking.");
        }
    }

    private void markFailed(Booking booking, RazorpayPayment payment, String paymentId) {
        payment.setRazorpayPaymentId(paymentId);
        payment.setStatus(RazorpayPaymentStatus.FAILED);
        booking.setPaymentStatus(PaymentStatus.FAILED);
        booking.setStatus(BookingStatus.CANCELLED);
        paymentRepository.save(payment);
        bookingRepository.save(booking);
    }

    private void publishBookingConfirmation(Booking booking) {
        if (booking.getSmsPhone() == null || booking.getSmsPhone().isBlank()) return;
        var show = booking.getShow();
        var theater = show.getScreen().getTheater();
        List<String> seats = booking.getSeats().stream().map(Seat::getSeatNumber).sorted().toList();
        eventPublisher.publishEvent(new BookingSmsRequested(
                booking.getSmsPhone(), String.valueOf(booking.getId()), show.getMovie().getTitle(),
                theater.getName(), show.getShowDate().format(DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH)),
                show.getStartTime().format(DateTimeFormatter.ofPattern("hh:mm a", Locale.ENGLISH)), seats));
    }

    private CreatePaymentOrderResponse orderResponse(RazorpayPayment payment) {
        return new CreatePaymentOrderResponse(payment.getRazorpayOrderId(), toPaise(payment.getAmount()),
                payment.getCurrency(), keyId, payment.getBookingId());
    }

    private RazorpayPaymentResponse paymentResponse(Booking booking, RazorpayPayment payment, boolean verified) {
        return new RazorpayPaymentResponse(booking.getId(), payment.getStatus().name(), verified,
                payment.getRazorpayPaymentId());
    }

    private void requireOwner(Booking booking, Long userId) {
        if (booking.getUser() == null || userId == null || !booking.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found.");
        }
    }

    private long toPaise(BigDecimal amount) {
        try {
            return amount.movePointRight(2).longValueExact();
        } catch (ArithmeticException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Ticket price must have at most two decimal places.");
        }
    }

    private boolean blank(String value) {
        return value == null || value.isBlank();
    }
}
