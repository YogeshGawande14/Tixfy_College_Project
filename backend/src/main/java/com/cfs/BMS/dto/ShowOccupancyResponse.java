package com.cfs.BMS.dto;

public record ShowOccupancyResponse(
        Long showId,
        long bookedSeats,
        long totalSeats,
        double occupancyPercentage,
        String crowdLevel
) {
}