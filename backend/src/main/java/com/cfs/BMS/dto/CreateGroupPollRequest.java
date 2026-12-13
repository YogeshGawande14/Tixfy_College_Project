package com.cfs.BMS.dto;

import java.util.List;

public record CreateGroupPollRequest(Long userId, String question, List<String> options) {
}
