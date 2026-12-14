package com.cfs.BMS.controller;

import com.cfs.BMS.dto.TheatreStatusRequest;
import com.cfs.BMS.dto.TheatreApplicationResponse;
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
                                                                        @RequestBody TheatreStatusRequest request) {
        return ResponseEntity.ok(superAdminService.updateTheatreStatus(id, request));
    }
}
