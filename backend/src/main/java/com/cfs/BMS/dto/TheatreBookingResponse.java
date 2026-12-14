package com.cfs.BMS.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

public record TheatreBookingResponse(Long bookingId, String customerName, String customerEmail,
                                     String movieTitle, String screenName, LocalDate showDate,
                                     LocalTime showTime, List<String> seats, String bookingStatus,
                                     String paymentStatus, Double totalPrice, LocalDateTime bookedAt) {}
