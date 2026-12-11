package com.codeduo.tixify.controller;

import com.codeduo.tixify.entity.Theater;
import com.codeduo.tixify.service.TheaterService;
import org.springframework.web.bind.annotation.*;
import java.util.List;

/** REST endpoints for theaters. */
@RestController
@RequestMapping("/api/theaters")
public class TheaterController {

    private final TheaterService theaterService;

    public TheaterController(TheaterService theaterService) {
        this.theaterService = theaterService;
    }

    @GetMapping
    public List<Theater> getAllTheaters() {
        return theaterService.getAllTheaters();
    }

    @GetMapping("/city/{id}")
    public List<Theater> getTheatersByCity(@PathVariable Integer id) {
        return theaterService.getTheatersByCity(id);
    }
}
