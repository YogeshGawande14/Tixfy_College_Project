package com.cfs.BMS.dto;

import java.math.BigDecimal;

public record TixifyPayConfirmResponse(Long bookingId, String txnid, BigDecimal amount,
                                       String paymentMode, String status, boolean testMode) {}
