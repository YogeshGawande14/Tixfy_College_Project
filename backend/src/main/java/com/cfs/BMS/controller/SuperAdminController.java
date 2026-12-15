package com.cfs.BMS.controller;

import com.cfs.BMS.dto.TheatreStatusRequest;
import com.cfs.BMS.dto.TheatreApplicationResponse;
import com.cfs.BMS.dto.PlatformStatusRequest;
import com.cfs.BMS.entity.City;
import com.cfs.BMS.entity.Movie;
import com.cfs.BMS.config.PortalAuthInterceptor;
import com.cfs.BMS.security.PortalPrincipal;
import com.cfs.BMS.service.SuperAdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/super-admin")
@RequiredArgsConstructor
public class SuperAdminController {
    private final SuperAdminService superAdminService;

    @GetMapping("/theatres")
    public ResponseEntity<List<TheatreApplicationResponse>> getTheatres(@RequestParam(defaultValue = "ALL") String status) {
        return ResponseEntity.ok(superAdminService.getTheatres(status));
    }

    @PutMapping("/theatres/{id}/status")
    public ResponseEntity<TheatreApplicationResponse> setTheatreStatus(@PathVariable Long id,
                                                                        @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal,
                                                                        @RequestBody TheatreStatusRequest request) {
        return ResponseEntity.ok(superAdminService.updateTheatreStatus(id, request, principal.userId()));
    }

    @GetMapping("/movies")
    public ResponseEntity<List<Movie>> getMovies() {
        return ResponseEntity.ok(superAdminService.getMovies());
    }

    @PutMapping("/movies/{id}/status")
    public ResponseEntity<Movie> setMovieStatus(@PathVariable Long id,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal,
            @RequestBody PlatformStatusRequest request) {
        return ResponseEntity.ok(superAdminService.updateMovieStatus(id, request.status(), request.reason(), principal.userId()));
    }

    @GetMapping("/cities")
    public ResponseEntity<List<City>> getCities() {
        return ResponseEntity.ok(superAdminService.getCities());
    }

    @PutMapping("/cities/{id}/status")
    public ResponseEntity<City> setCityStatus(@PathVariable Long id,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal,
            @RequestBody PlatformStatusRequest request) {
        if (request == null || request.status() == null || request.status().isBlank())
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Choose a city status.");
        boolean active = "ACTIVE".equalsIgnoreCase(request.status());
        if (!active && !"SUSPENDED".equalsIgnoreCase(request.status()))
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,
                    "City status must be ACTIVE or SUSPENDED.");
        return ResponseEntity.ok(superAdminService.updateCityStatus(id, active, request.reason(), principal.userId()));
    }
}
