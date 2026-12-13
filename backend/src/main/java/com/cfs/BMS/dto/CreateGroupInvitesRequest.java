package com.cfs.BMS.dto;

import java.util.List;

public record CreateGroupInvitesRequest(Long senderUserId, List<Long> recipientUserIds) {
}
