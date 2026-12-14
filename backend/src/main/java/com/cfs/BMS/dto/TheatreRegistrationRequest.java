package com.cfs.BMS.dto;

public record TheatreRegistrationRequest(
        String theatreName,
        Long cityId,
        String address,
        Integer totalScreens,
        Integer seatingCapacity,
        String licenseNumber,
        String managerName,
        String managerEmail,
        String managerPhone,
        String password
) {}
