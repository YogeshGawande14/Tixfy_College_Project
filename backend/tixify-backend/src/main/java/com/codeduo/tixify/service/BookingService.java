package com.codeduo.tixify.service;

import com.codeduo.tixify.entity.*;
import com.codeduo.tixify.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/** Transaction-safe business logic for seat availability and ticket bookings. */
@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final BookingSeatRepository bookingSeatRepository;
    private final ShowRepository showRepository;
    private final SeatRepository seatRepository;
    private final UserRepository userRepository;
    private final SeatLockRepository seatLockRepository;
    private final SeatLockService seatLockService;

    public BookingService(
            BookingRepository bookingRepository,
            BookingSeatRepository bookingSeatRepository,
            ShowRepository showRepository,
            SeatRepository seatRepository,
            UserRepository userRepository,
            SeatLockRepository seatLockRepository,
            SeatLockService seatLockService) {
        this.bookingRepository = bookingRepository;
        this.bookingSeatRepository = bookingSeatRepository;
        this.showRepository = showRepository;
        this.seatRepository = seatRepository;
        this.userRepository = userRepository;
        this.seatLockRepository = seatLockRepository;
        this.seatLockService = seatLockService;
    }

    public List<Seat> getAvailableSeats(Integer showId) {
        Show show = showRepository.findById(showId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found"));
        List<Seat> allSeats = seatRepository.findByScreenId(show.getScreen().getId());
        Set<Integer> bookedSeatIds = bookingSeatRepository
                .findByBookingShowIdAndBookingStatusNot(showId, "CANCELLED")
                .stream()
                .map(bs -> bs.getSeat().getId())
                .collect(Collectors.toSet());
        seatLockService.expireOldLocks();
        Set<Integer> lockedSeatIds = seatLockRepository
                .findByShowIdAndStatusAndExpiresAtAfter(showId, "ACTIVE", LocalDateTime.now())
                .stream()
                .map(l -> l.getSeat().getId())
                .collect(Collectors.toSet());
        return allSeats.stream()
                .filter(seat -> !bookedSeatIds.contains(seat.getId()) && !lockedSeatIds.contains(seat.getId()))
                .toList();
    }

    @Transactional
    public Booking createBooking(Integer userId, Integer showId, List<Integer> seatIds) {
        if (seatIds == null || seatIds.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select at least one seat");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        Show show = showRepository.findById(showId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found"));

        Set<Integer> alreadyBooked = bookingSeatRepository
                .findByBookingShowIdAndBookingStatusNot(showId, "CANCELLED")
                .stream()
                .map(bs -> bs.getSeat().getId())
                .collect(Collectors.toSet());

        List<Seat> selectedSeats = seatRepository.findAllById(seatIds);
        if (selectedSeats.size() != seatIds.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "One or more seats do not exist");
        }
        seatLockService.expireOldLocks();
        Map<Integer, SeatLock> activeLocks = seatLockRepository
                .findByShowIdAndStatusAndExpiresAtAfter(showId, "ACTIVE", LocalDateTime.now())
                .stream()
                .collect(Collectors.toMap(l -> l.getSeat().getId(), l -> l, (a, b) -> b));

        for (Seat seat : selectedSeats) {
            if (!seat.getScreen().getId().equals(show.getScreen().getId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seat does not belong to this show's screen");
            }
            if (alreadyBooked.contains(seat.getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Seat " + seat.getSeatNumber() + " is already booked");
            }
            SeatLock lock = activeLocks.get(seat.getId());
            if (lock != null && !lock.getUser().getId().equals(userId)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Seat " + seat.getSeatNumber() + " is temporarily held by another user");
            }
        }

        Booking booking = new Booking();
        booking.setUser(user);
        booking.setShow(show);
        booking.setTotalPrice(show.getTicketPrice().multiply(BigDecimal.valueOf(selectedSeats.size())));
        booking.setStatus("CONFIRMED");
        Booking savedBooking = bookingRepository.save(booking);

        for (Seat seat : selectedSeats) {
            BookingSeat bookingSeat = new BookingSeat();
            bookingSeat.setBooking(savedBooking);
            bookingSeat.setSeat(seat);
            bookingSeatRepository.save(bookingSeat);
        }
        seatLockService.releaseUserLocksForShow(userId, showId);
        return savedBooking;
    }

    public List<Map<String, Object>> getUserBookings(Integer userId) {
        return bookingRepository.findByUserId(userId).stream().map(this::toSummary).toList();
    }

    public Map<String, Object> getReceipt(Integer bookingId, Integer userId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (!booking.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed to view this receipt");
        }
        return toSummary(booking);
    }

    private Map<String, Object> toSummary(Booking booking) {
        List<String> seatNumbers = bookingSeatRepository.findByBookingId(booking.getId()).stream()
                .map(bs -> bs.getSeat().getSeatNumber())
                .toList();
        return Map.of(
                "id", booking.getId(),
                "movieTitle", booking.getShow().getMovie().getTitle(),
                "showDate", booking.getShow().getShowDate().toString(),
                "startTime", booking.getShow().getStartTime().toString(),
                "seats", seatNumbers,
                "totalPrice", booking.getTotalPrice(),
                "status", booking.getStatus()
        );
    }
}
