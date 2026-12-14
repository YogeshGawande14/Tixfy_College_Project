package com.cfs.BMS.dto;

import java.time.LocalDateTime;

public record TheatreRegistrationResponse(Long id, String name, String status,
                                          LocalDateTime createdAt, String managerEmail) {}
