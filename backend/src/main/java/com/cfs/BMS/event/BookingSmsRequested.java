package com.cfs.BMS.event;

import java.util.List;

public record BookingSmsRequested(String phone, String bookingId, String movieTitle,
                                  String theatreName, String showDate, String showTime,
                                  List<String> seats) {}
