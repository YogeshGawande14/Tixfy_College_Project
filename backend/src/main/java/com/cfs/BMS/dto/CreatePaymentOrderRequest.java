package com.cfs.BMS.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import java.util.List;

public record CreatePaymentOrderRequest(Long showId,
        @JsonAlias("selectedSeats") List<Long> seatIds, Long userId, String phone) {}
