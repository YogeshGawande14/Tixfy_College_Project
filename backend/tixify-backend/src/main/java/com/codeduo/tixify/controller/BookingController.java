package com.codeduo.tixify.controller;

import com.codeduo.tixify.entity.Booking;
import com.codeduo.tixify.entity.Seat;
import com.codeduo.tixify.service.BookingService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** REST endpoints for seat availability, bookings, and booking history. */
@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    public record BookingRequest(Integer userId, Integer showId, List<Integer> seatIds) {}

    @PostMapping
    public Map<String, Object> createBooking(@RequestBody BookingRequest request) {
        Booking booking = bookingService.createBooking(request.userId(), request.showId(), request.seatIds());
        return Map.of(
                "id", booking.getId(),
                "status", booking.getStatus(),
                "totalPrice", booking.getTotalPrice()
        );
    }

    @GetMapping("/show/{id}/available-seats")
    public List<Seat> getAvailableSeats(@PathVariable Integer id) {
        return bookingService.getAvailableSeats(id);
    }

    @GetMapping("/user/{userId}")
    public List<Map<String, Object>> getMyBookings(@PathVariable Integer userId) {
        return bookingService.getUserBookings(userId);
    }

    @GetMapping("/{id}/receipt")
    public Map<String, Object> getReceipt(@PathVariable Integer id, @RequestParam Integer userId) {
        return bookingService.getReceipt(id, userId);
    }
}
