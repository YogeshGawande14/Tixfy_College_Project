package com.cfs.BMS.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@ConditionalOnProperty(prefix = "tixify.email", name = "enabled", havingValue = "true")
public class EmailDeliveryService {
    private static final Logger log = LoggerFactory.getLogger(EmailDeliveryService.class);

    private final JavaMailSender mailSender;
    private final String fromAddress;
    private final String smtpUsername;
    private final String smtpPassword;
    private final String resendApiKey;
    private final RestClient resendClient = RestClient.builder()
            .baseUrl("https://api.resend.com")
            .build();

    public EmailDeliveryService(JavaMailSender mailSender,
                                @Value("${tixify.email.from:}") String fromAddress,
                                @Value("${spring.mail.username:}") String smtpUsername,
                                @Value("${spring.mail.password:}") String smtpPassword,
                                @Value("${tixify.email.resend-api-key:}") String resendApiKey) {
        this.mailSender = mailSender;
        this.fromAddress = fromAddress;
        this.smtpUsername = smtpUsername;
        this.smtpPassword = smtpPassword;
        this.resendApiKey = resendApiKey;
    }

    public boolean isConfigured() {
        return isResendConfigured() || isSmtpConfigured();
    }

    public boolean isResendConfigured() {
        return hasText(resendApiKey) && hasText(fromAddress);
    }

    public boolean send(String to, String subject, String text, String html,
                        String attachmentName, byte[] attachment, String attachmentContentType) {
        if (!isConfigured()) {
            log.warn("Email not sent: set RESEND_API_KEY and MAIL_FROM, or configure MAIL_USERNAME and MAIL_PASSWORD for SMTP.");
            return false;
        }
        boolean useResend = isResendConfigured();
        try {
            if (useResend) {
                sendWithResend(to, subject, text, html, attachmentName, attachment, attachmentContentType);
            } else {
                sendWithSmtp(to, subject, text, html, attachmentName, attachment, attachmentContentType);
            }
            return true;
        } catch (Exception exception) {
            String hint = useResend
                    ? "Resend API delivery failed. Check RESEND_API_KEY, MAIL_FROM sender verification, and provider quota."
                    : SmtpFailureHint.forException(exception);
            log.warn("Could not send Tixify email ({}). {}", exception.getClass().getSimpleName(), hint);
            return false;
        }
    }

    private void sendWithSmtp(String to, String subject, String text, String html,
                              String attachmentName, byte[] attachment, String attachmentContentType) throws Exception {
        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, attachment != null,
                StandardCharsets.UTF_8.name());
        if (hasText(fromAddress)) helper.setFrom(fromAddress);
        helper.setTo(to);
        helper.setSubject(subject);
        if (html == null) helper.setText(text);
        else helper.setText(text, html);
        if (attachment != null) {
            helper.addAttachment(attachmentName, new ByteArrayResource(attachment), attachmentContentType);
        }
        mailSender.send(message);
    }

    private void sendWithResend(String to, String subject, String text, String html,
                                String attachmentName, byte[] attachment, String attachmentContentType) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("from", fromAddress);
        payload.put("to", List.of(to));
        payload.put("subject", subject);
        payload.put("text", text);
        if (html != null) payload.put("html", html);
        if (attachment != null) {
            payload.put("attachments", List.of(Map.of(
                    "filename", attachmentName,
                    "content", Base64.getEncoder().encodeToString(attachment),
                    "content_type", attachmentContentType)));
        }

        resendClient.post()
                .uri("/emails")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + resendApiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .toBodilessEntity();
    }

    private boolean isSmtpConfigured() {
        return hasText(smtpUsername) && hasText(smtpPassword);
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
