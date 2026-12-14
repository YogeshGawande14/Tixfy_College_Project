package com.cfs.BMS.controller;

import com.cfs.BMS.config.PortalAuthInterceptor;
import com.cfs.BMS.dto.ScreenRequest;
import com.cfs.BMS.dto.ShowRequest;
import com.cfs.BMS.dto.TheatreBookingResponse;
import com.cfs.BMS.dto.TheatreDashboardResponse;
import com.cfs.BMS.dto.TicketVerificationRequest;
import com.cfs.BMS.dto.TicketVerificationResponse;
import com.cfs.BMS.entity.Screen;
import com.cfs.BMS.entity.Show;
import com.cfs.BMS.security.PortalPrincipal;
import com.cfs.BMS.service.ShowService;
import com.cfs.BMS.service.TheatrePortalService;
import com.cfs.BMS.service.TicketVerificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/theatre-admin")
@RequiredArgsConstructor
public class TheatreAdminController {
    private final TheatrePortalService portalService;
    private final ShowService showService;
    private final TicketVerificationService ticketVerificationService;

    @PostMapping("/tickets/verify")
    public ResponseEntity<TicketVerificationResponse> verifyTicket(
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal,
            @RequestBody TicketVerificationRequest request) {
        return ResponseEntity.ok(ticketVerificationService.admit(request.token(), principal.theatreId()));
    }

    @GetMapping("/dashboard")
    public ResponseEntity<TheatreDashboardResponse> dashboard(
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(portalService.dashboard(principal.theatreId()));
    }

    @GetMapping("/screens")
    public ResponseEntity<List<Screen>> screens(
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(portalService.screens(principal.theatreId()));
    }

    @PostMapping("/screens")
    public ResponseEntity<Screen> addScreen(
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal,
            @RequestBody ScreenRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(portalService.addScreen(principal.theatreId(), request));
    }

    @PutMapping("/screens/{screenId}")
    public ResponseEntity<Screen> updateScreen(
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal,
            @PathVariable Long screenId, @RequestBody ScreenRequest request) {
        return ResponseEntity.ok(portalService.updateScreen(principal.theatreId(), screenId, request));
    }

    @GetMapping("/shows")
    public ResponseEntity<List<Show>> shows(
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(showService.getTheatreShows(principal.theatreId()));
    }

    @PostMapping("/shows")
    public ResponseEntity<Show> addShow(
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal,
            @RequestBody ShowRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(showService.addShowForTheatre(principal.theatreId(), request));
    }

    @PutMapping("/shows/{showId}")
    public ResponseEntity<Show> updateShow(
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal,
            @PathVariable Long showId, @RequestBody ShowRequest request) {
        return ResponseEntity.ok(showService.updateTheatreShow(principal.theatreId(), showId, request));
    }

    @DeleteMapping("/shows/{showId}")
    public ResponseEntity<Void> deleteShow(
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal,
            @PathVariable Long showId) {
        showService.deleteTheatreShow(principal.theatreId(), showId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/bookings")
    public ResponseEntity<List<TheatreBookingResponse>> bookings(
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(portalService.bookings(principal.theatreId()));
    }
}
