package com.codeduo.tixify.controller;

import com.codeduo.tixify.entity.*;
import com.codeduo.tixify.service.OwnerService;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

/** REST endpoints for Theatre Owner operations. */
@RestController
@RequestMapping("/api/owner")
public class OwnerController {

    private final OwnerService ownerService;

    public OwnerController(OwnerService ownerService) {
        this.ownerService = ownerService;
    }

    public record OwnerRegisterRequest(String name, String email, String password, String phone, String theaterName, String theaterAddress, Integer cityId) {}
    public record TheaterUpdateRequest(String name, String address) {}
    public record ScreenRequest(String name, Integer totalSeats, Integer theaterId) {}
    public record ShowRequest(Integer movieId, Integer screenId, LocalDate showDate, LocalTime startTime, BigDecimal ticketPrice) {}

    @PostMapping("/register")
    public Map<String, Object> register(@RequestBody OwnerRegisterRequest req) {
        return ownerService.registerOwnerAndTheater(
                req.name(), req.email(), req.password(), req.phone(),
                req.theaterName(), req.theaterAddress(), req.cityId()
        );
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body) {
        return ownerService.ownerLogin(body.get("email"), body.get("password"));
    }

    @PutMapping("/theater/{id}")
    public Theater updateTheater(@PathVariable Integer id, @RequestBody TheaterUpdateRequest req) {
        return ownerService.updateTheater(id, req.name(), req.address());
    }

    @PostMapping("/screens")
    public Screen addScreen(@RequestBody ScreenRequest req) {
        return ownerService.addScreen(req.name(), req.totalSeats(), req.theaterId());
    }

    @GetMapping("/shows")
    public List<Show> getShows(@RequestParam(required = false) Integer ownerId) {
        return ownerService.getShows(ownerId);
    }

    @PostMapping("/shows")
    public Show addShow(@RequestBody ShowRequest req) {
        return ownerService.addShow(req.movieId(), req.screenId(), req.showDate(), req.startTime(), req.ticketPrice());
    }

    @GetMapping("/bookings")
    public List<Booking> getBookings(@RequestParam(required = false) Integer ownerId) {
        return ownerService.getBookings(ownerId);
    }
}
