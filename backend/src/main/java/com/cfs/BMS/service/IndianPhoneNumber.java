package com.cfs.BMS.service;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.regex.Pattern;

public final class IndianPhoneNumber {
    private static final Pattern VALID = Pattern.compile("^[6-9]\\d{9}$");

    private IndianPhoneNumber() {}

    public static String normalize(String value) {
        if (value == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid 10-digit Indian mobile number.");
        }
        String phone = value.strip().replaceAll("\\s+", "");
        if (phone.startsWith("+91")) phone = phone.substring(3);
        else if (phone.startsWith("91") && phone.length() == 12) phone = phone.substring(2);
        if (!VALID.matcher(phone).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid 10-digit Indian mobile number.");
        }
        return phone;
    }
}
