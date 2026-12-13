package com.cfs.BMS.dto;

public record DemoPaymentCompleteResponse(Long bookingId, String paymentStatus, boolean demoMode) {}
