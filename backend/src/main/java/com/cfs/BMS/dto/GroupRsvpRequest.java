package com.cfs.BMS.dto;

import java.util.List;

public record GroupRsvpRequest(Long userId, String rsvpStatus, List<String> selectedSeats) {
}
