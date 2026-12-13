package com.cfs.BMS.dto;

import java.util.List;

public record GroupMemberResponse(Long userId, String displayName, String role,
                                  String rsvpStatus, List<String> selectedSeats) {
}
