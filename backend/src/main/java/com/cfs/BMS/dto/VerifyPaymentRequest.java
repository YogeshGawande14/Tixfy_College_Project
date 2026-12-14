package com.cfs.BMS.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record VerifyPaymentRequest(
        @JsonProperty("razorpay_order_id") String orderId,
        @JsonProperty("razorpay_payment_id") String paymentId,
        @JsonProperty("razorpay_signature") String signature,
        Long bookingId,
        String phone) {}
