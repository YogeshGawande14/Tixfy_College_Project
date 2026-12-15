package com.cfs.BMS.service;

import com.cfs.BMS.dto.PortalLoginResponse;
import com.cfs.BMS.entity.PortalSession;
import com.cfs.BMS.entity.Theater;
import com.cfs.BMS.entity.User;
import com.cfs.BMS.repository.PortalSessionRepository;
import com.cfs.BMS.repository.TheaterRepository;
import com.cfs.BMS.security.PortalPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

@Service
@RequiredArgsConstructor
public class PortalSessionService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int SESSION_HOURS = 12;
    private final PortalSessionRepository sessionRepository;
    private final TheaterRepository theaterRepository;

    @Transactional
    public PortalLoginResponse create(User user) {
        String token = newToken();
        String role = normalizeRole(user.getRole());
        Theater theatre = "THEATRE_ADMIN".equals(role)
                ? theaterRepository.findByManagerId(user.getId()).orElseThrow(() ->
                    new ResponseStatusException(HttpStatus.FORBIDDEN,
                            "No theatre is linked to this manager account. Contact Tixify support."))
                : null;
        sessionRepository.save(PortalSession.builder()
                .tokenHash(hash(token)).user(user).expiresAt(LocalDateTime.now().plusHours(SESSION_HOURS)).build());
        return new PortalLoginResponse(user.getId(), user.getName(), user.getEmail(), role,
                theatre == null ? null : theatre.getId(),
                theatre == null ? null : theatre.getName(),
                theatre == null || theatre.getStatus() == null ? null : theatre.getStatus().name(), token,
                user.getPhone(), user.isEmailVerified(), user.isPhoneVerified());
    }

    @Transactional(readOnly = true)
    public PortalPrincipal resolve(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) return null;
        PortalSession session = sessionRepository.findByTokenHashAndExpiresAtAfter(hash(rawToken), LocalDateTime.now())
                .orElse(null);
        if (session == null) return null;
        User user = session.getUser();
        String role = normalizeRole(user.getRole());
        Long theatreId = null;
        if ("THEATRE_ADMIN".equals(role)) {
            Theater theatre = theaterRepository.findByManagerId(user.getId()).orElse(null);
            if (theatre == null) return null;
            theatreId = theatre.getId();
        }
        return new PortalPrincipal(user.getId(), role, theatreId, session.getId(), session.getTokenHash());
    }

    @Transactional
    public void revoke(PortalPrincipal principal) {
        if (principal != null && principal.tokenHash() != null)
            sessionRepository.deleteByTokenHash(principal.tokenHash());
    }

    public static String normalizeRole(String role) {
        String normalized = role == null ? "" : role.trim().toUpperCase();
        return switch (normalized) {
            case "ADMIN" -> "SUPER_ADMIN";
            case "CUSTOMER" -> "USER";
            // The project uses one dedicated owner/manager account per theatre.
            case "THEATRE_OWNER", "THEATRE_MANAGER" -> "THEATRE_ADMIN";
            default -> normalized;
        };
    }

    private String newToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to create portal session", exception);
        }
    }
}
