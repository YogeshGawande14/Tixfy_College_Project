package com.cfs.BMS.service;

import com.cfs.BMS.dto.ContactVerificationRequest;
import com.cfs.BMS.dto.ContactVerificationResponse;
import com.cfs.BMS.entity.ContactVerificationCode;
import com.cfs.BMS.entity.User;
import com.cfs.BMS.repository.ContactVerificationCodeRepository;
import com.cfs.BMS.repository.UserRepository;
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
public class ContactVerificationService {
    private static final int CODE_LIFETIME_MINUTES = 10;
    private static final int RESEND_WAIT_SECONDS = 60;
    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern CODE_PATTERN = Pattern.compile("^\\d{6}$");
    private static final SecureRandom RANDOM = new SecureRandom();

    private final ContactVerificationCodeRepository verificationRepository;
    private final UserRepository userRepository;
    private final ObjectProvider<PasswordResetEmailService> emailServiceProvider;
    private final SmsService smsService;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public ContactVerificationResponse sendRegistrationCode(ContactVerificationRequest request) {
        String method = normalizeMethod(request == null ? null : request.method());
        String email = normalizeEmail(request == null ? null : request.email());
        if (email == null || !EMAIL_PATTERN.matcher(email).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid email address.");
        }
        String destination = "EMAIL".equals(method) ? email : normalizePhone(request.phone());
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists. Sign in instead.");
        }
        if ("PHONE".equals(method) && userRepository.existsByPhone(destination)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This phone is already linked to an account. Sign in to verify it.");
        }
        return issueCode(method, destination, null, "there", null);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public ContactVerificationResponse sendCurrentUserCode(Long userId, ContactVerificationRequest request) {
        User user = findUser(userId);
        String method = normalizeMethod(request == null ? null : request.method());
        String destination;
        if ("EMAIL".equals(method)) {
            if (user.isEmailVerified()) return response("Your email is already verified.", true, user);
            destination = user.getEmail();
        } else {
            if (user.isPhoneVerified()) return response("Your mobile number is already verified.", true, user);
            String requestedPhone = request == null ? null : request.phone();
            destination = normalizePhone(requestedPhone == null || requestedPhone.isBlank() ? user.getPhone() : requestedPhone);
            String existingPhone = user.getPhone();
            if (userRepository.existsByPhone(destination)
                    && (existingPhone == null || !destination.equals(normalizePhone(existingPhone)))) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This mobile number is already linked to another account.");
            }
        }
        return issueCode(method, destination, user, user.getName(), user);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public ContactVerificationResponse verifyCurrentUserCode(Long userId, ContactVerificationRequest request) {
        User user = findUser(userId);
        String method = normalizeMethod(request == null ? null : request.method());
        String destination = "EMAIL".equals(method) ? user.getEmail()
                : normalizePhone(request == null || request.phone() == null || request.phone().isBlank()
                    ? user.getPhone() : request.phone());
        ContactVerificationCode challenge = verificationRepository
                .findByChannelAndDestinationAndUser_IdAndConsumedFalse(method, destination, userId)
                .orElseThrow(ContactVerificationService::invalidCode);
        verifyCode(challenge, request == null ? null : request.code());
        if ("EMAIL".equals(method)) {
            user.setEmailVerified(true);
        } else {
            String existingPhone = user.getPhone();
            if (userRepository.existsByPhone(destination)
                    && (existingPhone == null || !destination.equals(normalizePhone(existingPhone)))) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This mobile number is already linked to another account.");
            }
            user.setPhone(destination);
            user.setPhoneVerified(true);
        }
        challenge.setConsumed(true);
        verificationRepository.save(challenge);
        userRepository.save(user);
        return response("Contact verified. You can use Tixify without entering it again.", true, user);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public void consumeRegistrationCode(String method, String destination, String code) {
        String normalizedMethod = normalizeMethod(method);
        String normalizedDestination = "EMAIL".equals(normalizedMethod)
                ? normalizeEmail(destination) : normalizePhone(destination);
        ContactVerificationCode challenge = verificationRepository
                .findByChannelAndDestination(normalizedMethod, normalizedDestination)
                .filter(existing -> existing.getUser() == null && !existing.isConsumed())
                .orElseThrow(ContactVerificationService::invalidCode);
        verifyCode(challenge, code);
        challenge.setConsumed(true);
        verificationRepository.save(challenge);
    }

    private ContactVerificationResponse issueCode(String method, String destination,
                                                  User challengeOwner, String name, User account) {
        LocalDateTime now = LocalDateTime.now();
        ContactVerificationCode challenge = verificationRepository.findByChannelAndDestination(method, destination)
                .orElseGet(ContactVerificationCode::new);
        if (challenge.getRequestedAt() != null
                && challenge.getRequestedAt().isAfter(now.minusSeconds(RESEND_WAIT_SECONDS))) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Please wait 60 seconds before requesting another code.");
        }
        String code = String.format(Locale.ROOT, "%06d", RANDOM.nextInt(1_000_000));
        challenge.setChannel(method);
        challenge.setDestination(destination);
        challenge.setUser(challengeOwner);
        challenge.setCodeHash(passwordEncoder.encode(code));
        challenge.setRequestedAt(now);
        challenge.setExpiresAt(now.plusMinutes(CODE_LIFETIME_MINUTES));
        challenge.setFailedAttempts(0);
        challenge.setConsumed(false);
        verificationRepository.saveAndFlush(challenge);
        try {
            if ("EMAIL".equals(method)) {
                PasswordResetEmailService emailService = emailServiceProvider.getIfAvailable();
                if (emailService == null || !emailService.isConfigured()
                        || !emailService.sendRegistrationVerificationCode(destination, name, code)) {
                    throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                            "Email delivery is not configured or unavailable. Configure RESEND_API_KEY and MAIL_FROM, or SMTP credentials, then check the backend email log.");
                }
            } else {
                smsService.sendMessage(destination,
                        "Tixify verification code: " + code + ". Expires in 10 minutes. Do not share this code.");
            }
        } catch (RuntimeException exception) {
            challenge.setConsumed(true);
            challenge.setRequestedAt(now.minusSeconds(RESEND_WAIT_SECONDS));
            verificationRepository.save(challenge);
            throw exception;
        }
        return account == null
                ? new ContactVerificationResponse("Verification code sent. It expires in 10 minutes.", true, null, false, false)
                : response("Verification code sent. It expires in 10 minutes.", true, account);
    }

    private void verifyCode(ContactVerificationCode challenge, String code) {
        LocalDateTime now = LocalDateTime.now();
        if (challenge.getExpiresAt() == null || challenge.getExpiresAt().isBefore(now)
                || challenge.getFailedAttempts() >= MAX_FAILED_ATTEMPTS) {
            challenge.setConsumed(true);
            verificationRepository.save(challenge);
            throw invalidCode();
        }
        if (code == null || !CODE_PATTERN.matcher(code).matches()
                || !passwordEncoder.matches(code, challenge.getCodeHash())) {
            challenge.setFailedAttempts(challenge.getFailedAttempts() + 1);
            if (challenge.getFailedAttempts() >= MAX_FAILED_ATTEMPTS) challenge.setConsumed(true);
            verificationRepository.save(challenge);
            throw invalidCode();
        }
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found."));
    }

    private ContactVerificationResponse response(String message, boolean success, User user) {
        return new ContactVerificationResponse(message, success, user.getPhone(),
                user.isEmailVerified(), user.isPhoneVerified());
    }

    private static String normalizeMethod(String method) {
        String normalized = method == null ? "" : method.trim().toUpperCase(Locale.ROOT);
        if (!"EMAIL".equals(normalized) && !"PHONE".equals(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose email or phone verification.");
        }
        return normalized;
    }

    private static String normalizeEmail(String email) {
        return email == null || email.isBlank() ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    private static String normalizePhone(String phone) {
        return IndianPhoneNumber.normalize(phone);
    }

    private static ResponseStatusException invalidCode() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "The code is invalid or expired. Request a new code and try again.");
    }
}
