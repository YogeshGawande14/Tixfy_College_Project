package com.cfs.BMS.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import java.util.List;

public record DemoPaymentCreateRequest(Long userId, Long showId,
        @JsonAlias("selectedSeats") List<Long> seatIds) {}
