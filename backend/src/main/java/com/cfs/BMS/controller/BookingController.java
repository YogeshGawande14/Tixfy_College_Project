package com.cfs.BMS.controller;


import com.cfs.BMS.dto.BookingRequest;
import com.cfs.BMS.dto.BookingCreatedResponse;
import com.cfs.BMS.dto.BookingReceiptResponse;
import com.cfs.BMS.dto.BookingEmailResponse;
import com.cfs.BMS.dto.BookingEmailRequest;
import com.cfs.BMS.entity.Booking;
import com.cfs.BMS.entity.Seat;
import com.cfs.BMS.service.BookingService;
import com.cfs.BMS.config.PortalAuthInterceptor;
import com.cfs.BMS.security.PortalPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    public ResponseEntity<BookingCreatedResponse> createBooking(@RequestBody BookingRequest request)
    {
        BookingCreatedResponse booking = bookingService.createBooking(request);
        return ResponseEntity.status(org.springframework.http.HttpStatus.CREATED)
                .body(booking);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Booking> getBookingById(@PathVariable Long id,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal)
    {
        return ResponseEntity.ok(bookingService.getBookingByIdForUser(id, principal.userId()));
    }

    @GetMapping("/{id}/receipt")
    public ResponseEntity<BookingReceiptResponse> getBookingReceipt(
            @PathVariable Long id,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal
    ) {
        return ResponseEntity.ok(bookingService.getReceipt(id, principal.userId()));
    }

    @PostMapping("/{id}/email-confirmation")
    public ResponseEntity<BookingEmailResponse> sendBookingConfirmationEmail(
            @PathVariable Long id,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal,
            @RequestBody(required = false) BookingEmailRequest request
    ) {
        String customMessage = request == null ? null : request.customMessage();
        return ResponseEntity.ok(bookingService.sendConfirmationEmail(id, principal.userId(), customMessage));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Booking>> getBookingByUserId(
            @PathVariable Long userId,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal)
    {
        if (!principal.userId().equals(userId)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "You can only view your own bookings.");
        }
        return ResponseEntity.ok(bookingService.getBookingByUser(principal.userId()));
    }

    @GetMapping("/user/me")
    public ResponseEntity<List<Booking>> getMyBookings(
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(bookingService.getBookingByUser(principal.userId()));
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<Booking> cancelBooking(@PathVariable Long id,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal)
    {
        return ResponseEntity.ok(bookingService.cancelBookingForUser(id, principal.userId()));
    }

    @GetMapping("/show/{showId}/available-seats")
    public ResponseEntity<List<Seat>> getAvailableSeats(@PathVariable Long showId)
    {
        return ResponseEntity.ok(bookingService.getAvailableSeats(showId));
    }


}
