package com.cfs.BMS.service;

import com.cfs.BMS.dto.TheatreStatusRequest;
import com.cfs.BMS.dto.TheatreApplicationResponse;
import com.cfs.BMS.entity.Theater;
import com.cfs.BMS.enums.TheaterStatus;
import com.cfs.BMS.repository.TheaterRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SuperAdminService {
    private final TheaterRepository theaterRepository;

    @Transactional(readOnly = true)
    public List<TheatreApplicationResponse> getTheatres(String filter) {
        List<Theater> theatres;
        if (filter == null || filter.isBlank() || "ALL".equalsIgnoreCase(filter))
            theatres = theaterRepository.findAllByOrderByCreatedAtDesc();
        else theatres = theaterRepository.findByStatusOrderByCreatedAtDesc(parseStatus(filter));
        return theatres.stream().map(this::toResponse).toList();
    }

    @Transactional
    public TheatreApplicationResponse updateTheatreStatus(Long id, TheatreStatusRequest request) {
        if (request == null || request.status() == null || request.status().isBlank())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a theatre status.");
        Theater theatre = theaterRepository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Theatre application not found."));
        TheaterStatus next = parseStatus(request.status());
        TheaterStatus current = theatre.getStatus();
        boolean allowed = (current == TheaterStatus.PENDING && (next == TheaterStatus.ACTIVE || next == TheaterStatus.REJECTED))
                || (current == TheaterStatus.ACTIVE && next == TheaterStatus.SUSPENDED)
                || (current == TheaterStatus.SUSPENDED && next == TheaterStatus.ACTIVE);
        if (!allowed) throw new ResponseStatusException(HttpStatus.CONFLICT,
                "That status change is not allowed from " + current + ".");
        if (next == TheaterStatus.REJECTED && (request.rejectionReason() == null || request.rejectionReason().isBlank()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Add a short reason when rejecting an application.");
        theatre.setStatus(next);
        theatre.setRejectionReason(next == TheaterStatus.REJECTED ? request.rejectionReason().trim() : null);
        return toResponse(theaterRepository.save(theatre));
    }

    private TheatreApplicationResponse toResponse(Theater theatre) {
        var manager = theatre.getManager();
        return new TheatreApplicationResponse(theatre.getId(), theatre.getName(),
                theatre.getCity() == null ? "" : theatre.getCity().getName(), theatre.getAddress(),
                theatre.getTotalScreens(), theatre.getSeatingCapacity(), theatre.getLicenseNumber(),
                theatre.getStatus() == null ? "" : theatre.getStatus().name(), theatre.getRejectionReason(),
                theatre.getCreatedAt(), manager == null ? null : manager.getId(),
                manager == null ? "" : manager.getName(), manager == null ? "" : manager.getEmail(),
                manager == null ? "" : manager.getPhone());
    }

    private TheaterStatus parseStatus(String value) {
        try { return TheaterStatus.valueOf(value.trim().toUpperCase()); }
        catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Status must be PENDING, ACTIVE, REJECTED, or SUSPENDED.");
        }
    }
}
