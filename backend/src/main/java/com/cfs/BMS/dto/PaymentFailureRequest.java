package com.cfs.BMS.dto;

public record PaymentFailureRequest(Long bookingId, String orderId, String paymentId) {}
