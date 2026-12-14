package com.cfs.BMS.controller;

import com.cfs.BMS.dto.CreatePaymentOrderRequest;
import com.cfs.BMS.dto.CreatePaymentOrderResponse;
import com.cfs.BMS.dto.PaymentFailureRequest;
import com.cfs.BMS.dto.VerifyPaymentRequest;
import com.cfs.BMS.dto.VerifyPaymentResponse;
import com.cfs.BMS.service.PaymentService;
import com.cfs.BMS.config.PortalAuthInterceptor;
import com.cfs.BMS.security.PortalPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/payment")
@RequiredArgsConstructor
public class PaymentController {
    private final PaymentService paymentService;

    @PostMapping("/create-order")
    public ResponseEntity<CreatePaymentOrderResponse> createOrder(@RequestBody CreatePaymentOrderRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        if (request.userId() == null || !request.userId().equals(principal.userId()))
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN, "You can only book for your signed-in account.");
        return ResponseEntity.ok(paymentService.createOrder(request));
    }

    @PostMapping("/verify")
    public ResponseEntity<VerifyPaymentResponse> verify(@RequestBody VerifyPaymentRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(paymentService.verify(request, principal.userId()));
    }

    @PostMapping("/failure")
    public ResponseEntity<Map<String, Boolean>> recordFailure(@RequestBody PaymentFailureRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        paymentService.recordFailure(request, principal.userId());
        return ResponseEntity.ok(Map.of("recorded", true));
    }
}
