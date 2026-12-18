package com.cfs.BMS.controller;

import com.cfs.BMS.config.PortalAuthInterceptor;
import com.cfs.BMS.dto.TixifyPayConfirmRequest;
import com.cfs.BMS.dto.TixifyPayConfirmResponse;
import com.cfs.BMS.security.PortalPrincipal;
import com.cfs.BMS.service.TixifyPayService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/payments/tixify-pay")
@RequiredArgsConstructor
public class TixifyPayController {
    private final TixifyPayService service;

    @Value("${tixify.pay.enabled:false}")
    private boolean enabled;

    @PostMapping("/confirm")
    public ResponseEntity<TixifyPayConfirmResponse> confirm(
            @RequestBody TixifyPayConfirmRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        if (!enabled) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tixify Pay test mode is disabled.");
        return ResponseEntity.ok(service.confirm(request == null ? null : request.bookingId(), principal.userId()));
    }
}
