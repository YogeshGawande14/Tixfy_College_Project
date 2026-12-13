package com.cfs.BMS.dto;

import java.time.LocalDateTime;

public record GroupInviteResponse(
        Long inviteId,
        Long groupId,
        String groupCode,
        String groupName,
        String movieTitle,
        Long senderUserId,
        String senderName,
        Long recipientUserId,
        String recipientName,
        String status,
        LocalDateTime createdAt
) {
}
