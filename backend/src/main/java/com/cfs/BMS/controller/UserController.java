package com.cfs.BMS.controller;


import com.cfs.BMS.dto.LoginRequest;
import com.cfs.BMS.dto.UserRequest;
import com.cfs.BMS.dto.ForgotPasswordRequest;
import com.cfs.BMS.dto.VerifyPasswordResetCodeRequest;
import com.cfs.BMS.dto.ResetPasswordRequest;
import com.cfs.BMS.dto.PasswordResetResponse;
import com.cfs.BMS.dto.ContactVerificationRequest;
import com.cfs.BMS.dto.ContactVerificationResponse;
import com.cfs.BMS.entity.User;
import com.cfs.BMS.service.PasswordResetService;
import com.cfs.BMS.service.UserService;
import com.cfs.BMS.service.PortalSessionService;
import com.cfs.BMS.service.ContactVerificationService;
import com.cfs.BMS.config.PortalAuthInterceptor;
import com.cfs.BMS.security.PortalPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final PasswordResetService passwordResetService;
    private final PortalSessionService portalSessionService;
    private final ContactVerificationService contactVerificationService;


    @PostMapping("/register")
    private ResponseEntity<User> register(@RequestBody UserRequest request)
    {
        return  ResponseEntity.ok(userService.register(request));
    }

    @PostMapping("/registration/send-code")
    public ResponseEntity<ContactVerificationResponse> sendRegistrationVerificationCode(
            @RequestBody ContactVerificationRequest request) {
        return ResponseEntity.ok(contactVerificationService.sendRegistrationCode(request));
    }

    @PostMapping("/me/verification/send-code")
    public ResponseEntity<ContactVerificationResponse> sendCurrentUserVerificationCode(
            @RequestBody ContactVerificationRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(contactVerificationService.sendCurrentUserCode(principal.userId(), request));
    }

    @PostMapping("/me/verification/verify-code")
    public ResponseEntity<ContactVerificationResponse> verifyCurrentUserContact(
            @RequestBody ContactVerificationRequest request,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal) {
        return ResponseEntity.ok(contactVerificationService.verifyCurrentUserCode(principal.userId(), request));
    }

    @GetMapping("/admin/setup-available")
    public ResponseEntity<Boolean> isAdminSetupAvailable() {
        return ResponseEntity.ok(userService.isAdminSetupAvailable());
    }

    @PostMapping("/admin/register")
    public ResponseEntity<User> registerFirstAdmin(
            @RequestBody UserRequest request,
            @RequestHeader(value = "X-Admin-Setup-Token", required = false) String setupToken) {
        return ResponseEntity.status(201).body(userService.registerFirstAdmin(request, setupToken));
    }

    @PostMapping("/login")
    private ResponseEntity<com.cfs.BMS.dto.PortalLoginResponse> login(@RequestBody LoginRequest request)
    {
        User user = userService.login(request);
        if (!"USER".equals(PortalSessionService.normalizeRole(user.getRole()))) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN,
                    "Staff accounts must use their staff portal sign-in.");
        }
        if (!user.isEmailVerified()) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN,
                    "Verify your email before signing in. Request a new verification code if needed.");
        }
        return ResponseEntity.ok(portalSessionService.create(user));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<PasswordResetResponse> requestPasswordReset(@RequestBody ForgotPasswordRequest request) {
        return ResponseEntity.ok(passwordResetService.requestCode(request));
    }

    @PostMapping("/verify-reset-code")
    public ResponseEntity<PasswordResetResponse> verifyPasswordResetCode(
            @RequestBody VerifyPasswordResetCodeRequest request) {
        return ResponseEntity.ok(passwordResetService.verifyCode(request));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<PasswordResetResponse> resetPassword(@RequestBody ResetPasswordRequest request) {
        return ResponseEntity.ok(passwordResetService.resetPassword(request));
    }

    @GetMapping
    private ResponseEntity<List<User>> getAllUsers()
    {
        return  ResponseEntity.ok(userService.getAllUser());
    }

    @GetMapping("/{id}")
    private ResponseEntity<User> getUserById(@PathVariable Long id,
            @RequestAttribute(PortalAuthInterceptor.PRINCIPAL_ATTRIBUTE) PortalPrincipal principal)
    {
        if (!id.equals(principal.userId()) && !"SUPER_ADMIN".equals(principal.role()))
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "You can only view your own account.");
        return  ResponseEntity.ok(userService.getUserById(id));
    }
}
