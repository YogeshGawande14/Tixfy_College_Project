package com.cfs.BMS.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

public record BookingReceiptResponse(
        Long bookingId,
        String bookingCode,
        String customerName,
        String movieTitle,
        String theaterName,
        String cityName,
        String screenName,
        LocalDate showDate,
        LocalTime startTime,
        LocalTime endTime,
        List<String> seatNumbers,
        Double totalPrice,
        String status,
        LocalDateTime bookedAt,
        String ticketToken,
        LocalDateTime ticketUsedAt,
        String paymentId
) {
    public BookingReceiptResponse(Long bookingId, String bookingCode, String customerName, String movieTitle,
            String theaterName, String cityName, String screenName, LocalDate showDate, LocalTime startTime,
            LocalTime endTime, List<String> seatNumbers, Double totalPrice, String status,
            LocalDateTime bookedAt, String ticketToken, LocalDateTime ticketUsedAt) {
        this(bookingId, bookingCode, customerName, movieTitle, theaterName, cityName, screenName, showDate,
                startTime, endTime, seatNumbers, totalPrice, status, bookedAt, ticketToken, ticketUsedAt, null);
    }
}
