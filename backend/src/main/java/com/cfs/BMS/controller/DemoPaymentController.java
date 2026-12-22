package com.cfs.BMS.controller;

import com.cfs.BMS.dto.DemoPaymentCompleteRequest;
import com.cfs.BMS.dto.DemoPaymentCompleteResponse;
import com.cfs.BMS.dto.DemoPaymentCreateRequest;
import com.cfs.BMS.dto.DemoPaymentSessionResponse;
import com.cfs.BMS.service.DemoPaymentService;
import com.cfs.BMS.config.PortalAuthInterceptor;
import com.cfs.BMS.security.PortalPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/demo-payment")
@RequiredArgsConstructor
public class DemoPaymentController {
    private final DemoPaymentService demoPaymentService;

    @Value("${tixify.demo-payment.enabled:false}")
    private boolean demoPaymentEnabled;

    @PostMapping("/create")
    public ResponseEntity<DemoPaymentSessionResponse> create(@RequestBody DemoPaymentCreateRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        if (!demoPaymentEnabled) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Demo payment is disabled.");
        }
        if (request.userId() == null || !request.userId().equals(principal.userId()))
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN, "You can only create a booking for your signed-in account.");
        return ResponseEntity.ok(demoPaymentService.create(request));
    }

    @PostMapping("/complete")
    public ResponseEntity<DemoPaymentCompleteResponse> complete(@RequestBody DemoPaymentCompleteRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        if (!demoPaymentEnabled) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Demo payment is disabled.");
        }
        return ResponseEntity.ok(demoPaymentService.complete(request, principal.userId()));
    }
}
