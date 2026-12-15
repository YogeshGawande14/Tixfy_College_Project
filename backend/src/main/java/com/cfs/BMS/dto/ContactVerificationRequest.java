package com.cfs.BMS.dto;

public record ContactVerificationRequest(String method, String email, String phone, String code) {}
