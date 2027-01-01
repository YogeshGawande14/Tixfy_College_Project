package com.cfs.BMS.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
public class EmailSetupLogger {
    private static final Logger log = LoggerFactory.getLogger(EmailSetupLogger.class);

    private final boolean enabled;
    private final String username;
    private final String password;
    private final String fromAddress;
    private final String resendApiKey;
    private final String host;
    private final int port;

    public EmailSetupLogger(@Value("${tixify.email.enabled:true}") boolean enabled,
                            @Value("${spring.mail.username:}") String username,
                            @Value("${spring.mail.password:}") String password,
                            @Value("${tixify.email.from:}") String fromAddress,
                            @Value("${tixify.email.resend-api-key:}") String resendApiKey,
                            @Value("${spring.mail.host:smtp.gmail.com}") String host,
                            @Value("${spring.mail.port:587}") int port) {
        this.enabled = enabled;
        this.username = username;
        this.password = password;
        this.fromAddress = fromAddress;
        this.resendApiKey = resendApiKey;
        this.host = host;
        this.port = port;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void reportEmailReadiness() {
        if (!enabled) {
            log.info("Tixify email is disabled (EMAIL_ENABLED=false).");
        } else if (resendApiKey != null && !resendApiKey.isBlank()
                && fromAddress != null && !fromAddress.isBlank()) {
            log.info("Tixify email is configured through the Resend HTTPS API.");
        } else if (username == null || username.isBlank() || password == null || password.isBlank()) {
            log.warn("Tixify email is enabled but no delivery provider is configured. Set RESEND_API_KEY and MAIL_FROM, or MAIL_USERNAME and MAIL_PASSWORD for SMTP.");
        } else {
            log.info("Tixify email credentials are configured for SMTP host {}:{}.", host, port);
        }
    }
}
