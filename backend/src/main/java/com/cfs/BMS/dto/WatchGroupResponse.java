package com.cfs.BMS.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record WatchGroupResponse(
        Long id,
        String groupCode,
        String groupName,
        Long movieId,
        String movieTitle,
        Long showId,
        String theaterName,
        LocalDate showDate,
        LocalTime showTime,
        Double ticketPrice,
        Long hostUserId,
        String hostName,
        String status,
        LocalDateTime createdAt
) {
}
