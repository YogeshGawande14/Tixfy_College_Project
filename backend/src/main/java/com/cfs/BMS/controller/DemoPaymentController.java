package com.cfs.BMS.controller;

import com.cfs.BMS.dto.DemoPaymentCompleteRequest;
import com.cfs.BMS.dto.DemoPaymentCompleteResponse;
import com.cfs.BMS.dto.DemoPaymentCreateRequest;
import com.cfs.BMS.dto.DemoPaymentSessionResponse;
import com.cfs.BMS.service.DemoPaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/demo-payment")
@RequiredArgsConstructor
public class DemoPaymentController {
    private final DemoPaymentService demoPaymentService;

    @PostMapping("/create")
    public ResponseEntity<DemoPaymentSessionResponse> create(@RequestBody DemoPaymentCreateRequest request) {
        return ResponseEntity.ok(demoPaymentService.create(request));
    }

    @PostMapping("/complete")
    public ResponseEntity<DemoPaymentCompleteResponse> complete(@RequestBody DemoPaymentCompleteRequest request) {
        return ResponseEntity.ok(demoPaymentService.complete(request));
    }
}
