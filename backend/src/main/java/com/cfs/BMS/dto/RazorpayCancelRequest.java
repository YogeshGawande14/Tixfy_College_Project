package com.cfs.BMS.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record RazorpayCancelRequest(Long bookingId,
        @JsonProperty("razorpay_order_id") String orderId) {}
