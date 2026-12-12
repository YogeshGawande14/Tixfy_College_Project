package com.cfs.BMS.dto;

public record VerifyPasswordResetCodeRequest(String email, String code) {
}
