package com.cfs.BMS.controller;

import com.cfs.BMS.dto.SmsTestRequest;
import com.cfs.BMS.dto.SmsTestResponse;
import com.cfs.BMS.service.IndianPhoneNumber;
import com.cfs.BMS.service.SmsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/sms")
@RequiredArgsConstructor
public class SmsController {
    private final SmsService smsService;

    @PostMapping("/test")
    public SmsTestResponse sendTestSms(@RequestBody SmsTestRequest request) {
        if (request == null || request.message() == null || request.message().isBlank()
                || request.message().length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide an SMS message of up to 500 characters.");
        }
        String phone = IndianPhoneNumber.normalize(request.phone());
        smsService.sendMessage(phone, request.message());
        return new SmsTestResponse(true, "SMS request accepted by Fast2SMS.");
    }
}
