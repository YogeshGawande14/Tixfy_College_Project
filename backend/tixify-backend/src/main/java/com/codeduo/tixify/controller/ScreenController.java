package com.codeduo.tixify.controller;

import com.codeduo.tixify.entity.Screen;
import com.codeduo.tixify.service.ScreenService;
import org.springframework.web.bind.annotation.*;
import java.util.List;

/** REST endpoints for theater screens. */
@RestController
@RequestMapping("/api/screens")
public class ScreenController {

    private final ScreenService screenService;

    public ScreenController(ScreenService screenService) {
        this.screenService = screenService;
    }

    @GetMapping("/theater/{id}")
    public List<Screen> getScreensByTheater(@PathVariable Integer id) {
        return screenService.getScreensByTheater(id);
    }
}
