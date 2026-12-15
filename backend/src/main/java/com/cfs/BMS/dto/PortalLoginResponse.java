package com.cfs.BMS.dto;

public record PortalLoginResponse(Long id, String name, String email, String role,
                                  Long theatreId, String theatreName, String theatreStatus,
                                  String token, String phone, boolean emailVerified, boolean phoneVerified) {}
