package com.cfs.BMS.dto;

public record ContactVerificationResponse(String message, boolean success,
                                          String phone, boolean emailVerified, boolean phoneVerified) {}
