package com.cfs.BMS.service;

import com.cfs.BMS.dto.LoginRequest;
import com.cfs.BMS.dto.UserRequest;
import com.cfs.BMS.entity.User;
import com.cfs.BMS.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final ContactVerificationService contactVerificationService;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Value("${tixify.admin.setup-token:}")
    private String adminSetupToken;

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public User register(UserRequest request) {
        validateCredentials(request);
        String email = normalizeEmail(request.getEmail());
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        String verificationMethod = request.getVerificationMethod() == null ? ""
                : request.getVerificationMethod().trim().toUpperCase(java.util.Locale.ROOT);
        if (!"EMAIL".equals(verificationMethod) && !"PHONE".equals(verificationMethod)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Verify either your email or your mobile number.");
        }
        String phone = "PHONE".equals(verificationMethod) ? IndianPhoneNumber.normalize(request.getPhone()) : null;
        if (phone != null && userRepository.existsByPhone(phone)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This mobile number is already linked to an account.");
        }
        contactVerificationService.consumeRegistrationCode(verificationMethod,
                "EMAIL".equals(verificationMethod) ? email : phone, request.getVerificationCode());

        User user = User.builder()
                .name(request.getName().trim())
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(phone)
                .emailVerified("EMAIL".equals(verificationMethod))
                .phoneVerified("PHONE".equals(verificationMethod))
                .role("USER")
                .build();
        return userRepository.save(user);
    }

    public boolean isAdminSetupAvailable() {
        return !userRepository.existsByRoleIgnoreCase("ADMIN")
                && !userRepository.existsByRoleIgnoreCase("SUPER_ADMIN");
    }

    public synchronized User registerFirstAdmin(UserRequest request, String setupToken) {
        if (!isAdminSetupAvailable()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An admin account is already set up.");
        }
        if (adminSetupToken != null && !adminSetupToken.isBlank()) {
            byte[] expected = adminSetupToken.trim().getBytes(StandardCharsets.UTF_8);
            byte[] provided = setupToken == null
                    ? new byte[0]
                    : setupToken.trim().getBytes(StandardCharsets.UTF_8);
            if (!MessageDigest.isEqual(expected, provided)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Invalid or missing admin setup token.");
            }
        }
        validateCredentials(request);

        String email = normalizeEmail(request.getEmail());
        var existingUser = userRepository.findByEmail(email);
        if (existingUser.isPresent()) {
            User account = existingUser.get();
            if (!passwordMatches(request.getPassword(), account.getPassword())) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "The existing account password is incorrect.");
            }
            account.setPassword(encodeIfNeeded(account.getPassword()));
            account.setRole("SUPER_ADMIN");
            if (request.getPhone() != null && !request.getPhone().isBlank()) {
                account.setPhone(request.getPhone().trim());
            }
            return userRepository.save(account);
        }

        User admin = User.builder()
                .name(request.getName().trim())
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(trimToNull(request.getPhone()))
                .role("SUPER_ADMIN")
                .build();
        return userRepository.save(admin);
    }

    public User registerTheatreManager(String name, String email, String phone, String password) {
        if (name == null || name.isBlank() || email == null || email.isBlank()
                || password == null || password.length() < 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Manager name, email, and a password of at least 8 characters are required.");
        }
        String normalizedEmail = normalizeEmail(email);
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }
        String normalizedPhone = IndianPhoneNumber.normalize(phone);
        User manager = User.builder()
                .name(name.trim())
                .email(normalizedEmail)
                .phone(normalizedPhone)
                .password(passwordEncoder.encode(password))
                .role("THEATRE_ADMIN")
                .build();
        return userRepository.save(manager);
    }

    public User login(LoginRequest request) {
        if (request == null || request.getEmail() == null || request.getEmail().isBlank()
                || request.getPassword() == null || request.getPassword().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email and password are required.");
        }
        User user = userRepository.findByEmail(normalizeEmail(request.getEmail()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));
        if (!passwordMatches(request.getPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }
        String upgradedPassword = encodeIfNeeded(user.getPassword());
        if (!upgradedPassword.equals(user.getPassword())) {
            user.setPassword(upgradedPassword);
            user = userRepository.save(user);
        }
        return user;
    }

    public List<User> getAllUser() {
        return userRepository.findAll();
    }

    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found."));
    }

    private void validateCredentials(UserRequest request) {
        if (request == null || request.getName() == null || request.getName().isBlank()
                || request.getEmail() == null || request.getEmail().isBlank()
                || request.getPassword() == null || request.getPassword().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Name, email, and password are required.");
        }
        if (request.getPassword().length() < 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at least 8 characters.");
        }
    }

    private boolean passwordMatches(String rawPassword, String storedPassword) {
        if (rawPassword == null || storedPassword == null) {
            return false;
        }
        return isBcryptHash(storedPassword)
                ? passwordEncoder.matches(rawPassword, storedPassword)
                : rawPassword.equals(storedPassword);
    }

    private String encodeIfNeeded(String storedPassword) {
        return isBcryptHash(storedPassword) ? storedPassword : passwordEncoder.encode(storedPassword);
    }

    private boolean isBcryptHash(String value) {
        return value != null && (value.startsWith("$2a$") || value.startsWith("$2b$") || value.startsWith("$2y$"));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
