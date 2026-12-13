package com.cfs.BMS.dto;

import java.time.LocalDateTime;
import java.util.List;

public record GroupPollResponse(Long id, String question, String status, Long createdByUserId,
                                Long myOptionId, long totalVotes, List<GroupPollOptionResponse> options,
                                LocalDateTime createdAt) {
}
