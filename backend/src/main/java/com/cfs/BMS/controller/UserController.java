package com.cfs.BMS.controller;


import com.cfs.BMS.dto.LoginRequest;
import com.cfs.BMS.dto.UserRequest;
import com.cfs.BMS.dto.ForgotPasswordRequest;
import com.cfs.BMS.dto.VerifyPasswordResetCodeRequest;
import com.cfs.BMS.dto.ResetPasswordRequest;
import com.cfs.BMS.dto.PasswordResetResponse;
import com.cfs.BMS.entity.User;
import com.cfs.BMS.service.PasswordResetService;
import com.cfs.BMS.service.UserService;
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


    @PostMapping("/register")
    private ResponseEntity<User> register(@RequestBody UserRequest request)
    {
        return  ResponseEntity.ok(userService.register(request));
    }

    @GetMapping("/admin/setup-available")
    public ResponseEntity<Boolean> isAdminSetupAvailable() {
        return ResponseEntity.ok(userService.isAdminSetupAvailable());
    }

    @PostMapping("/admin/register")
    public ResponseEntity<User> registerFirstAdmin(@RequestBody UserRequest request) {
        return ResponseEntity.status(201).body(userService.registerFirstAdmin(request));
    }

    @PostMapping("/login")
    private ResponseEntity<User> login(@RequestBody LoginRequest request)
    {
        return  ResponseEntity.ok(userService.login(request));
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
    private ResponseEntity<User> getUserById(@PathVariable Long id)
    {
        return  ResponseEntity.ok(userService.getUserById(id));
    }
}
