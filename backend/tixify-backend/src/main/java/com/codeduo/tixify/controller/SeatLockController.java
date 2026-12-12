package com.codeduo.tixify.controller;

import com.codeduo.tixify.service.SeatLockService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** REST endpoints for 5-minute temporary seat locking. */
@RestController
@RequestMapping("/api/seat-locks")
public class SeatLockController {

    private final SeatLockService seatLockService;

    public SeatLockController(SeatLockService seatLockService) {
        this.seatLockService = seatLockService;
    }

    public record LockRequest(Integer userId, Integer showId, List<Integer> seatIds) {}

    @PostMapping("/lock")
    public Map<String, Object> lockSeats(@RequestBody LockRequest req) {
        return seatLockService.lockSeats(req.userId(), req.showId(), req.seatIds());
    }

    @PostMapping("/release")
    public Map<String, String> releaseSeats(@RequestBody LockRequest req) {
        seatLockService.releaseUserLocksForShow(req.userId(), req.showId());
        return Map.of("status", "released");
    }

    @GetMapping("/show/{showId}")
    public List<Map<String, Object>> getActiveLocks(@PathVariable Integer showId) {
        return seatLockService.getActiveLocks(showId);
    }
}
