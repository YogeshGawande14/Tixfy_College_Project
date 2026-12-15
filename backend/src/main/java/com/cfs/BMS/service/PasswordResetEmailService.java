package com.cfs.BMS.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

@Service
@ConditionalOnProperty(prefix = "tixify.email", name = "enabled", havingValue = "true")
public class PasswordResetEmailService {
    private static final Logger log = LoggerFactory.getLogger(PasswordResetEmailService.class);

    private final JavaMailSender mailSender;
    private final String fromAddress;
    private final String username;
    private final String password;

    public PasswordResetEmailService(JavaMailSender mailSender,
                                     @Value("${tixify.email.from:}") String fromAddress,
                                     @Value("${spring.mail.username:}") String username,
                                     @Value("${spring.mail.password:}") String password) {
        this.mailSender = mailSender;
        this.fromAddress = fromAddress;
        this.username = username;
        this.password = password;
    }

    public boolean isConfigured() {
        return username != null && !username.isBlank() && password != null && !password.isBlank();
    }

    public boolean sendCode(String email, String name, String code) {
        if (!isConfigured()) return false;
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
            if (fromAddress != null && !fromAddress.isBlank()) helper.setFrom(fromAddress);
            helper.setTo(email);
            helper.setSubject("Your Tixify password reset code");
            helper.setText("Hi " + name + ",\n\n"
                    + "Use this 5-digit code to reset your Tixify password: " + code + "\n\n"
                    + "The code expires in 10 minutes and can only be used once. "
                    + "If you did not request a password reset, you can ignore this email.");
            mailSender.send(message);
            return true;
        } catch (Exception exception) {
            log.warn("Could not send a Tixify password reset message: {}", exception.getMessage());
            return false;
        }
    }

    public boolean sendRegistrationVerificationCode(String email, String name, String code) {
        if (!isConfigured()) return false;
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
            if (fromAddress != null && !fromAddress.isBlank()) helper.setFrom(fromAddress);
            helper.setTo(email);
            helper.setSubject("Verify your Tixify account");
            helper.setText("Hi " + name + ",\n\n"
                    + "Your 6-digit Tixify verification code is: " + code + "\n\n"
                    + "This code expires in 10 minutes and can be used once. "
                    + "If you did not request this code, you can ignore this email.");
            mailSender.send(message);
            return true;
        } catch (Exception exception) {
            log.warn("Could not send a Tixify verification message: {}", exception.getClass().getSimpleName());
            return false;
        }
    }
}
