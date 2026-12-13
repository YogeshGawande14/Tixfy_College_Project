package com.cfs.BMS.dto;

public record CreatePaymentOrderResponse(String orderId, long amount, String currency,
        String keyId, Long bookingId) {}
