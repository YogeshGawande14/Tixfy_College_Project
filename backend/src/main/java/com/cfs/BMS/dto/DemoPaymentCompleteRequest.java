package com.cfs.BMS.dto;

public record DemoPaymentCompleteRequest(Long bookingId, String paymentReference, String outcome) {}
