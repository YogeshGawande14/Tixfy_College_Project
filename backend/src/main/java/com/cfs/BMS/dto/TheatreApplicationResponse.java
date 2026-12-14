package com.cfs.BMS.dto;

import java.time.LocalDateTime;

public record TheatreApplicationResponse(Long id, String name, String cityName, String address,
                                         Integer totalScreens, Integer seatingCapacity,
                                         String licenseNumber, String status, String rejectionReason,
                                         LocalDateTime createdAt, Long managerId, String managerName,
                                         String managerEmail, String managerPhone) {}
