package com.cfs.BMS.service;

import com.cfs.BMS.dto.ForgotPasswordRequest;
import com.cfs.BMS.dto.PasswordResetResponse;
import com.cfs.BMS.dto.ResetPasswordRequest;
import com.cfs.BMS.dto.VerifyPasswordResetCodeRequest;
import com.cfs.BMS.entity.PasswordResetCode;
import com.cfs.BMS.repository.PasswordResetCodeRepository;
import com.cfs.BMS.repository.UserRepository;
import com.cfs.BMS.repository.PortalSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class PasswordResetService {
    private static final int CODE_LIFETIME_MINUTES = 10;
    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int RESEND_WAIT_SECONDS = 60;
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern CODE_PATTERN = Pattern.compile("^\\d{5}$");
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordResetCodeRepository resetCodeRepository;
    private final PortalSessionRepository portalSessionRepository;
    private final ObjectProvider<PasswordResetEmailService> emailServiceProvider;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Transactional
    public PasswordResetResponse requestCode(ForgotPasswordRequest request) {
        PasswordResetEmailService emailService = emailServiceProvider.getIfAvailable();
        if (emailService == null || !emailService.isConfigured()) {
            return new PasswordResetResponse(
                    "Password reset is temporarily unavailable. Please try again later.",
                    false);
        }

        String email = normalizeEmail(request == null ? null : request.email());
        if (email == null || !EMAIL_PATTERN.matcher(email).matches()) return requestAccepted();

        var user = userRepository.findByEmail(email);
        if (user.isEmpty()) return requestAccepted();

        LocalDateTime now = LocalDateTime.now();
        var previousRequest = resetCodeRepository.findByEmail(email);
        if (previousRequest.isPresent()
                && previousRequest.get().getRequestedAt().isAfter(now.minusSeconds(RESEND_WAIT_SECONDS))) {
            return requestAccepted();
        }

        String code = String.format(Locale.ROOT, "%05d", RANDOM.nextInt(100_000));
        if (!emailService.sendCode(email, user.get().getName(), code)) return requestAccepted();

        PasswordResetCode resetCode = previousRequest.orElseGet(PasswordResetCode::new);
        resetCode.setEmail(email);
        resetCode.setCodeHash(passwordEncoder.encode(code));
        resetCode.setRequestedAt(now);
        resetCode.setExpiresAt(now.plusMinutes(CODE_LIFETIME_MINUTES));
        resetCode.setFailedAttempts(0);
        resetCode.setVerified(false);
        resetCode.setUsed(false);
        resetCodeRepository.save(resetCode);
        return requestAccepted();
    }

    @Transactional
    public PasswordResetResponse verifyCode(VerifyPasswordResetCodeRequest request) {
        String email = normalizeEmail(request == null ? null : request.email());
        PasswordResetCode resetCode = findUsableCode(email);
        if (request.code() == null || !CODE_PATTERN.matcher(request.code()).matches()
                || !passwordEncoder.matches(request.code(), resetCode.getCodeHash())) {
            recordFailedAttempt(resetCode);
            throw invalidCode();
        }

        resetCode.setVerified(true);
        resetCodeRepository.save(resetCode);
        userRepository.findByEmail(email).ifPresent(user -> {
            user.setEmailVerified(true);
            userRepository.save(user);
        });
        return new PasswordResetResponse("Code verified. You can choose a new password.", true);
    }

    @Transactional
    public PasswordResetResponse resetPassword(ResetPasswordRequest request) {
        if (request == null || request.newPassword() == null || request.confirmPassword() == null
                || request.newPassword().length() < 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Choose a password with at least 8 characters.");
        }
        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The passwords do not match.");
        }

        String email = normalizeEmail(request.email());
        PasswordResetCode resetCode = findUsableCode(email);
        if (!resetCode.isVerified() || request.code() == null
                || !passwordEncoder.matches(request.code(), resetCode.getCodeHash())) {
            if (resetCode.isVerified()) recordFailedAttempt(resetCode);
            throw invalidCode();
        }

        var user = userRepository.findByEmail(email)
                .orElseThrow(PasswordResetService::invalidCode);
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        portalSessionRepository.deleteByUserId(user.getId());

        resetCode.setUsed(true);
        resetCode.setVerified(false);
        resetCodeRepository.save(resetCode);
        return new PasswordResetResponse("Password changed. You can now sign in.", true);
    }

    private PasswordResetResponse requestAccepted() {
        return new PasswordResetResponse("If this email is registered, a reset code has been sent.", true);
    }

    private PasswordResetCode findUsableCode(String email) {
        PasswordResetCode resetCode = email == null ? null
                : resetCodeRepository.findByEmailAndUsedFalse(email).orElse(null);
        if (resetCode == null || resetCode.getExpiresAt() == null
                || resetCode.getExpiresAt().isBefore(LocalDateTime.now())
                || resetCode.getFailedAttempts() >= MAX_FAILED_ATTEMPTS) {
            throw invalidCode();
        }
        return resetCode;
    }

    private void recordFailedAttempt(PasswordResetCode resetCode) {
        resetCode.setFailedAttempts(resetCode.getFailedAttempts() + 1);
        if (resetCode.getFailedAttempts() >= MAX_FAILED_ATTEMPTS) resetCode.setUsed(true);
        resetCodeRepository.save(resetCode);
    }

    private static ResponseStatusException invalidCode() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "The code is invalid or expired. Request a new code and try again.");
    }

    private String normalizeEmail(String email) {
        return email == null || email.isBlank() ? null : email.trim().toLowerCase(Locale.ROOT);
    }
}
