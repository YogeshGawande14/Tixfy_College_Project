package com.cfs.BMS.dto;

public record DemoPaymentSessionResponse(Long bookingId, String paymentReference,
        long amount, String currency, String paymentStatus, boolean demoMode) {}
