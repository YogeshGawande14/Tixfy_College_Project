package com.cfs.BMS.dto;

import java.time.LocalDateTime;
import java.util.List;

public record TicketVerificationResponse(boolean valid, String message, String bookingCode,
                                         String movieTitle, String theatreName, String showDate,
                                         String showTime, List<String> seats, LocalDateTime usedAt) {}
