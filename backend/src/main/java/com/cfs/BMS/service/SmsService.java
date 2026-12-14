package com.cfs.BMS.service;

import com.cfs.BMS.event.BookingSmsRequested;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class SmsService {
    private static final Logger log = LoggerFactory.getLogger(SmsService.class);
    private static final Pattern SEAT_NUMBER = Pattern.compile("^(.*?)(\\d+)$");
    private static final Comparator<String> SEAT_ORDER = Comparator
            .comparing(SmsService::seatPrefix, String.CASE_INSENSITIVE_ORDER)
            .thenComparingLong(SmsService::seatIndex)
            .thenComparing(String.CASE_INSENSITIVE_ORDER);
    private final String apiKey;
    private final String apiUrl;
    private final RestClient restClient = RestClient.create();

    public SmsService(@Value("${fast2sms.api.key:}") String apiKey,
                      @Value("${fast2sms.api.url}") String apiUrl) {
        this.apiKey = apiKey;
        this.apiUrl = apiUrl;
    }

    public void sendBookingConfirmationSms(String phone, String bookingId, String movieTitle,
                                           String theatreName, String showDate, String showTime,
                                           java.util.List<String> seats) {
        String message = "Tixify Booking Confirmed!\n"
                + "ID: #" + oneLine(bookingId) + "\n"
                + "Movie: " + oneLine(movieTitle) + "\n"
                + "Theatre: " + oneLine(theatreName) + "\n"
                + "Date: " + oneLine(showDate) + " | Time: " + oneLine(showTime) + "\n"
                + "Seats: " + seats.stream().map(SmsService::oneLine).sorted(SEAT_ORDER).collect(Collectors.joining(", ")) + "\n"
                + "Show this SMS at entry.";
        sendMessage(phone, message);
    }

    public void sendBookingConfirmationSms(BookingSmsRequested event) {
        sendBookingConfirmationSms(event.phone(), event.bookingId(), event.movieTitle(),
                event.theatreName(), event.showDate(), event.showTime(), event.seats());
    }

    public void sendMessage(String phone, String message) {
        String normalizedPhone = IndianPhoneNumber.normalize(phone);
        if (apiKey == null || apiKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Set FAST2SMS_API_KEY in the IntelliJ run configuration to enable SMS.");
        }
        if (message == null || message.isBlank() || message.length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "SMS message must contain 1 to 500 characters.");
        }
        try {
            String response = restClient.post()
                    .uri(apiUrl)
                    .header("authorization", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("route", "q", "message", message, "flash", 0, "numbers", normalizedPhone))
                    .retrieve()
                    .body(String.class);
            if (response == null || response.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Fast2SMS returned an empty response; check the backend log before retrying.");
            }
            JSONObject result;
            try {
                result = new JSONObject(response);
            } catch (RuntimeException exception) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Fast2SMS returned an unreadable response; check the backend log before retrying.");
            }
            if (!result.optBoolean("return", false)) {
                String reason = result.optString("message", "Fast2SMS did not accept the SMS request.");
                log.warn("Fast2SMS declined SMS for phone ending {} (provider status {})",
                        normalizedPhone.substring(6), result.opt("status_code"));
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, reason);
            }
            log.info("Fast2SMS accepted SMS for phone ending {} (request {})",
                    normalizedPhone.substring(6), result.optString("request_id", "not provided"));
        } catch (RestClientResponseException exception) {
            log.warn("Fast2SMS rejected message for phone ending {} (HTTP {})",
                    normalizedPhone.substring(6), exception.getStatusCode().value());
            throw exception;
        } catch (RuntimeException exception) {
            log.warn("Fast2SMS request failed for phone ending {} ({})",
                    normalizedPhone.substring(6), exception.getClass().getSimpleName());
            throw exception;
        }
    }

    private static String oneLine(String value) {
        if (value == null || value.isBlank()) return "N/A";
        return value.replaceAll("[\\r\\n\\t]+", " ").replaceAll("\\s{2,}", " ").strip();
    }

    private static String seatPrefix(String seat) {
        Matcher matcher = SEAT_NUMBER.matcher(seat);
        return matcher.matches() ? matcher.group(1) : seat;
    }

    private static long seatIndex(String seat) {
        Matcher matcher = SEAT_NUMBER.matcher(seat);
        if (!matcher.matches()) return Long.MAX_VALUE;
        try {
            return Long.parseLong(matcher.group(2));
        } catch (NumberFormatException exception) {
            return Long.MAX_VALUE;
        }
    }
}
