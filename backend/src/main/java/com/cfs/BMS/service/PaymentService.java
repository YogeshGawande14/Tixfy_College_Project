package com.cfs.BMS.service;

import com.cfs.BMS.dto.*;
import com.cfs.BMS.entity.Booking;
import com.cfs.BMS.entity.Seat;
import com.cfs.BMS.entity.Show;
import com.cfs.BMS.event.BookingSmsRequested;
import com.cfs.BMS.enums.BookingStatus;
import com.cfs.BMS.enums.PaymentStatus;
import com.cfs.BMS.repository.BookingRepository;
import com.cfs.BMS.repository.SeatRepository;
import lombok.RequiredArgsConstructor;
import org.json.JSONObject;
import com.razorpay.Order;
import com.razorpay.Payment;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class PaymentService {
    private static final int MAX_SEATS = 10;

    private final BookingRepository bookingRepository;
    private final SeatRepository seatRepository;
    private final UserService userService;
    private final ShowService showService;
    private final ApplicationEventPublisher eventPublisher;
    private final SeatLayoutPolicyService seatLayoutPolicyService;

    @Value("${razorpay.key.id:}")
    private String keyId;
    @Value("${razorpay.key.secret:}")
    private String keySecret;

    @Transactional(isolation = org.springframework.transaction.annotation.Isolation.READ_COMMITTED)
    public CreatePaymentOrderResponse createOrder(CreatePaymentOrderRequest request) {
        ensureConfigured();
        if (request == null || request.userId() == null || request.showId() == null
                || request.seatIds() == null || request.seatIds().isEmpty()
                || request.seatIds().size() > MAX_SEATS || request.seatIds().stream().anyMatch(id -> id == null)
                || new HashSet<>(request.seatIds()).size() != request.seatIds().size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Select 1 to 10 different seats and provide a user and show");
        }
        List<Long> seatIds = request.seatIds().stream().sorted().toList();
        var user = userService.getUserById(request.userId());
        if (!user.isEmailVerified() && !user.isPhoneVerified()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Verify your email or mobile number once before booking.");
        }
        String smsPhone = user.isPhoneVerified() ? IndianPhoneNumber.normalize(user.getPhone()) : null;
        Show show = showService.getShowById(request.showId());
        List<Seat> seats = seatRepository.findAllByIdsForUpdate(seatIds);
        if (seats.size() != seatIds.size() || seats.stream().anyMatch(seat -> seat.getScreen() == null
                || !seat.getScreen().getId().equals(show.getScreen().getId()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "All selected seats must exist and belong to this show's screen");
        }
        int holdSeconds = seatLayoutPolicyService.holdTimeoutSeconds(show.getScreen());
        var occupied = bookingRepository.findOccupiedSeatIdsByShowId(show.getId(),
                LocalDateTime.now().minusSeconds(holdSeconds));
        if (seatIds.stream().anyMatch(occupied::contains)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "One or more selected seats are no longer available. Refresh the seat map.");
        }
        var blocked = seatLayoutPolicyService.blockedSeatCodes(show.getScreen());
        if (seats.stream().anyMatch(seat -> blocked.contains(seat.getSeatNumber().toUpperCase(java.util.Locale.ROOT))))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "One or more selected seats are blocked by the theatre.");
        seatLayoutPolicyService.validateNoSingleSeatGap(show.getScreen(), seatRepository.findByScreenId(show.getScreen().getId()),
                seats, seatRepository.findAllById(occupied));
        if (show.getTicketPrice() == null || show.getTicketPrice() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This show has no valid ticket price");
        }

        BigDecimal total = seatLayoutPolicyService.validateAndPrice(show.getScreen(), seats, show.getTicketPrice());
        long amountPaise;
        try {
            amountPaise = total.movePointRight(2).longValueExact();
        } catch (ArithmeticException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ticket price must have at most two decimal places");
        }
        if (amountPaise <= 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid booking amount");

        Booking booking = bookingRepository.save(Booking.builder().user(user).show(show).seats(seats)
                .smsPhone(smsPhone).totalPrice(total.doubleValue()).status(BookingStatus.PENDING)
                .paymentStatus(PaymentStatus.PENDING).build());
        try {
            JSONObject body = new JSONObject().put("amount", amountPaise).put("currency", "INR")
                    .put("receipt", "TIX-" + booking.getId());
            Order order = new RazorpayClient(keyId, keySecret).orders.create(body);
            String orderId = order.get("id");
            booking.setRazorpayOrderId(orderId);
            bookingRepository.save(booking);
            return new CreatePaymentOrderResponse(orderId, amountPaise, "INR", keyId, booking.getId());
        } catch (RazorpayException | RuntimeException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Could not create a Razorpay test order. Check your Test Mode keys and backend log.", ex);
        }
    }

    @Transactional
    public VerifyPaymentResponse verify(VerifyPaymentRequest request, Long userId) {
        ensureConfigured();
        if (request == null || request.bookingId() == null || blank(request.orderId())
                || blank(request.paymentId()) || blank(request.signature())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Booking and Razorpay payment details are required");
        }
        Booking booking = bookingRepository.findByIdAndUserId(request.bookingId(), userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (!request.orderId().equals(booking.getRazorpayOrderId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay order does not match this booking");
        }
        if (booking.getPaymentStatus() == PaymentStatus.PAID) {
            if (request.paymentId().equals(booking.getRazorpayPaymentId()))
                return new VerifyPaymentResponse(booking.getId(), PaymentStatus.PAID.name(), true);
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking has already been paid");
        }
        if (booking.getStatus() != BookingStatus.PENDING
                || (booking.getPaymentStatus() != PaymentStatus.PENDING && booking.getPaymentStatus() != PaymentStatus.FAILED)
                || booking.getBookedAt().isBefore(LocalDateTime.now().minusSeconds(
                        seatLayoutPolicyService.holdTimeoutSeconds(booking.getShow().getScreen())))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Seat hold expired. Select the seats again.");
        }
        try {
            JSONObject callback = new JSONObject().put("razorpay_order_id", request.orderId())
                    .put("razorpay_payment_id", request.paymentId())
                    .put("razorpay_signature", request.signature());
            if (!Utils.verifyPaymentSignature(callback, keySecret))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay signature is invalid");
            Payment payment = new RazorpayClient(keyId, keySecret).payments.fetch(request.paymentId());
            if (!request.orderId().equals(payment.get("order_id"))
                    || ((Number) payment.get("amount")).longValue() != Math.round(booking.getTotalPrice() * 100)
                    || !"INR".equals(payment.get("currency"))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment details do not match the booking");
            }
            if (!"captured".equalsIgnoreCase(payment.get("status")))
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Payment is not captured yet. Enable automatic capture in Razorpay Test Mode and retry.");
        } catch (RazorpayException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Could not confirm payment status with Razorpay. Retry shortly.", ex);
        }
        booking.setRazorpayPaymentId(request.paymentId());
        booking.setRazorpaySignature(request.signature());
        booking.setPaymentStatus(PaymentStatus.PAID);
        booking.setStatus(BookingStatus.CONFIRMED);
        if (booking.getTicketToken() == null) booking.setTicketToken(BookingService.newTicketToken());
        bookingRepository.save(booking);
        Show show = booking.getShow();
        var theater = show.getScreen().getTheater();
        List<String> seats = booking.getSeats().stream()
                .map(Seat::getSeatNumber)
                .sorted()
                .toList();
        if (booking.getSmsPhone() != null && !booking.getSmsPhone().isBlank()) {
            eventPublisher.publishEvent(new BookingSmsRequested(
                    booking.getSmsPhone(), String.valueOf(booking.getId()), show.getMovie().getTitle(),
                    theater.getName(), show.getShowDate().format(DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH)),
                    show.getStartTime().format(DateTimeFormatter.ofPattern("hh:mm a", Locale.ENGLISH)), seats));
        }
        return new VerifyPaymentResponse(booking.getId(), PaymentStatus.PAID.name(), true);
    }

    @Transactional
    public void recordFailure(PaymentFailureRequest request, Long userId) {
        ensureConfigured();
        if (request == null || request.bookingId() == null || blank(request.orderId()) || blank(request.paymentId()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Booking and payment details are required");
        Booking booking = bookingRepository.findByIdAndUserId(request.bookingId(), userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (!request.orderId().equals(booking.getRazorpayOrderId()) || booking.getStatus() != BookingStatus.PENDING)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay order does not match a pending booking");
        try {
            Payment payment = new RazorpayClient(keyId, keySecret).payments.fetch(request.paymentId());
            if (!request.orderId().equals(payment.get("order_id"))
                    || !"failed".equalsIgnoreCase(payment.get("status")))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay has not confirmed this payment as failed");
            booking.setPaymentStatus(PaymentStatus.FAILED);
            bookingRepository.save(booking);
        } catch (RazorpayException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not confirm payment status with Razorpay", ex);
        }
    }

    private void ensureConfigured() {
        if (blank(keyId) || blank(keySecret))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the IntelliJ run configuration.");
        if (!keyId.startsWith("rzp_test_"))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Test Mode only: configure a Razorpay key beginning with rzp_test_.");
    }

    private boolean blank(String value) { return value == null || value.isBlank(); }
}
