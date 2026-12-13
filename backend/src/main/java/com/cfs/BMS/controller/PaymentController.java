package com.cfs.BMS.controller;

import com.cfs.BMS.dto.CreatePaymentOrderRequest;
import com.cfs.BMS.dto.CreatePaymentOrderResponse;
import com.cfs.BMS.dto.PaymentFailureRequest;
import com.cfs.BMS.dto.VerifyPaymentRequest;
import com.cfs.BMS.dto.VerifyPaymentResponse;
import com.cfs.BMS.service.PaymentService;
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
    public ResponseEntity<CreatePaymentOrderResponse> createOrder(@RequestBody CreatePaymentOrderRequest request) {
        return ResponseEntity.ok(paymentService.createOrder(request));
    }

    @PostMapping("/verify")
    public ResponseEntity<VerifyPaymentResponse> verify(@RequestBody VerifyPaymentRequest request) {
        return ResponseEntity.ok(paymentService.verify(request));
    }

    @PostMapping("/failure")
    public ResponseEntity<Map<String, Boolean>> recordFailure(@RequestBody PaymentFailureRequest request) {
        paymentService.recordFailure(request);
        return ResponseEntity.ok(Map.of("recorded", true));
    }
}
