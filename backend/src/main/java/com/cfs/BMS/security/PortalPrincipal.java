package com.cfs.BMS.security;

public record PortalPrincipal(Long userId, String role, Long theatreId, Long sessionId,
                              String tokenHash) {}
