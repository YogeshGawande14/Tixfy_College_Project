package com.cfs.BMS.dto;

public record VerifyPaymentResponse(Long bookingId, String paymentStatus, boolean verified) {}
