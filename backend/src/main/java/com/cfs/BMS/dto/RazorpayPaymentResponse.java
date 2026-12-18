package com.cfs.BMS.dto;

public record RazorpayPaymentResponse(Long bookingId, String status, boolean verified, String paymentId) {}
