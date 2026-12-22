package com.cfs.BMS.controller;

import com.cfs.BMS.config.PortalAuthInterceptor;
import com.cfs.BMS.dto.CreateRazorpayOrderRequest;
import com.cfs.BMS.dto.CreatePaymentOrderResponse;
import com.cfs.BMS.dto.RazorpayCancelRequest;
import com.cfs.BMS.dto.RazorpayConfirmRequest;
import com.cfs.BMS.dto.RazorpayPaymentResponse;
import com.cfs.BMS.security.PortalPrincipal;
import com.cfs.BMS.service.RazorpayCheckoutService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments/razorpay")
@RequiredArgsConstructor
public class RazorpayPaymentController {
    private final RazorpayCheckoutService checkoutService;

    @PostMapping("/create-order")
    public ResponseEntity<CreatePaymentOrderResponse> createOrder(
            @RequestBody CreateRazorpayOrderRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(checkoutService.createOrder(request.bookingId(), principal.userId()));
    }

    @PostMapping("/confirm")
    public ResponseEntity<RazorpayPaymentResponse> confirm(
            @RequestBody RazorpayConfirmRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(checkoutService.confirm(request, principal.userId()));
    }

    @PostMapping("/cancel")
    public ResponseEntity<RazorpayPaymentResponse> cancel(
            @RequestBody RazorpayCancelRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(checkoutService.cancel(request, principal.userId()));
    }
}
