package com.cfs.BMS.dto;

public record TheatreDashboardResponse(Long theatreId, String theatreName, String cityName,
                                       String status, int totalScreens, int seatingCapacity,
                                       long screenCount, long activeShows, long bookings,
                                       double revenue) {}
