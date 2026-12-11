package com.codeduo.tixify.controller;

import com.codeduo.tixify.entity.Seat;
import com.codeduo.tixify.service.SeatService;
import org.springframework.web.bind.annotation.*;
import java.util.List;

/** REST endpoints for screen seats. */
@RestController
@RequestMapping("/api/seats")
public class SeatController {

    private final SeatService seatService;

    public SeatController(SeatService seatService) {
        this.seatService = seatService;
    }

    @GetMapping("/screen/{id}")
    public List<Seat> getSeatsByScreen(@PathVariable Integer id) {
        return seatService.getSeatsByScreen(id);
    }
}
