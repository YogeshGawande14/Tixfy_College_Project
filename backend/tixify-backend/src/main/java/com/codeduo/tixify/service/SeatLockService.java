package com.codeduo.tixify.service;

import com.codeduo.tixify.entity.*;
import com.codeduo.tixify.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/** Handles 5-minute temporary seat locks so two users cannot grab the same seat. */
@Service
public class SeatLockService {

    public static final int LOCK_MINUTES = 5;

    private final SeatLockRepository seatLockRepository;
    private final BookingSeatRepository bookingSeatRepository;
    private final ShowRepository showRepository;
    private final SeatRepository seatRepository;
    private final UserRepository userRepository;

    public SeatLockService(
            SeatLockRepository seatLockRepository,
            BookingSeatRepository bookingSeatRepository,
            ShowRepository showRepository,
            SeatRepository seatRepository,
            UserRepository userRepository) {
        this.seatLockRepository = seatLockRepository;
        this.bookingSeatRepository = bookingSeatRepository;
        this.showRepository = showRepository;
        this.seatRepository = seatRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Map<String, Object> lockSeats(Integer userId, Integer showId, List<Integer> seatIds) {
        if (seatIds == null || seatIds.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select at least one seat to lock");
        }
        expireOldLocks();

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        Show show = showRepository.findById(showId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found"));

        Set<Integer> bookedIds = bookingSeatRepository
                .findByBookingShowIdAndBookingStatusNot(showId, "CANCELLED")
                .stream()
                .map(bs -> bs.getSeat().getId())
                .collect(Collectors.toSet());

        LocalDateTime now = LocalDateTime.now();
        Map<Integer, SeatLock> activeLocksBySeat = seatLockRepository
                .findByShowIdAndStatusAndExpiresAtAfter(showId, "ACTIVE", now)
                .stream()
                .collect(Collectors.toMap(l -> l.getSeat().getId(), l -> l, (a, b) -> b));

        List<Seat> seats = seatRepository.findAllById(seatIds);
        if (seats.size() != seatIds.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "One or more seats not found");
        }

        for (Seat seat : seats) {
            if (!seat.getScreen().getId().equals(show.getScreen().getId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seat does not belong to this screen");
            }
            if (bookedIds.contains(seat.getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Seat " + seat.getSeatNumber() + " is already booked");
            }
            SeatLock existing = activeLocksBySeat.get(seat.getId());
            if (existing != null && !existing.getUser().getId().equals(userId)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Seat " + seat.getSeatNumber() + " is temporarily held by another user");
            }
        }

        releaseUserLocksForShow(userId, showId);

        LocalDateTime expiresAt = now.plusMinutes(LOCK_MINUTES);
        for (Seat seat : seats) {
            SeatLock lock = new SeatLock();
            lock.setShow(show);
            lock.setSeat(seat);
            lock.setUser(user);
            lock.setExpiresAt(expiresAt);
            lock.setStatus("ACTIVE");
            seatLockRepository.save(lock);
        }

        return Map.of(
                "showId", showId,
                "seatIds", seatIds,
                "expiresAt", expiresAt.toString(),
                "lockSeconds", LOCK_MINUTES * 60
        );
    }

    @Transactional
    public void releaseUserLocksForShow(Integer userId, Integer showId) {
        List<SeatLock> locks = seatLockRepository.findByShowIdAndUserIdAndStatus(showId, userId, "ACTIVE");
        for (SeatLock lock : locks) {
            lock.setStatus("RELEASED");
        }
        seatLockRepository.saveAll(locks);
    }

    public List<Map<String, Object>> getActiveLocks(Integer showId) {
        return seatLockRepository.findByShowIdAndStatusAndExpiresAtAfter(showId, "ACTIVE", LocalDateTime.now())
                .stream()
                .map(l -> Map.<String, Object>of(
                        "seatId", l.getSeat().getId(),
                        "userId", l.getUser().getId(),
                        "expiresAt", l.getExpiresAt().toString()
                ))
                .toList();
    }

    @Transactional
    public void expireOldLocks() {
        List<SeatLock> expired = seatLockRepository.findByStatusAndExpiresAtBefore("ACTIVE", LocalDateTime.now());
        for (SeatLock lock : expired) {
            lock.setStatus("EXPIRED");
        }
        if (!expired.isEmpty()) {
            seatLockRepository.saveAll(expired);
        }
    }
}
