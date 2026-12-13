package com.cfs.BMS.dto;

import java.time.LocalDateTime;

public record GroupMessageResponse(Long id, Long senderUserId, String senderName,
                                   String messageType, String content, LocalDateTime timestamp) {
}
