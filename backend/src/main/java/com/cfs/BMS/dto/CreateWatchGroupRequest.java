package com.cfs.BMS.dto;

public record CreateWatchGroupRequest(Long userId, Long movieId, Long showId, String groupName) {
}
