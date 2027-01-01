package com.cfs.BMS.service;

import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailSendException;

import java.net.ConnectException;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

final class SmtpFailureHint {
    private SmtpFailureHint() {}

    static String forException(Exception exception) {
        List<Throwable> causes = causes(exception);
        for (Throwable cause : causes) {
            if (cause instanceof MailAuthenticationException
                    || cause.getClass().getName().contains("AuthenticationFailedException")) {
                return "SMTP authentication was rejected. Check that MAIL_USERNAME and the provider app password belong to the same account.";
            }
            if (cause instanceof UnknownHostException) {
                return "SMTP host could not be resolved. Check MAIL_HOST and network/DNS access.";
            }
            if (cause instanceof ConnectException || cause instanceof SocketTimeoutException) {
                return "Could not connect to the SMTP server. Check MAIL_HOST, MAIL_PORT, STARTTLS, and network access.";
            }
            if (cause instanceof MailSendException) {
                return "SMTP delivery failed. Check STARTTLS, sender permissions, and the recipient address.";
            }
        }
        String chain = causes.stream()
                .map(cause -> cause.getClass().getSimpleName())
                .collect(Collectors.joining(" -> "));
        return "SMTP failure cause chain: " + chain
                + ". Check the provider response and SMTP/TLS settings.";
    }

    private static List<Throwable> causes(Throwable exception) {
        List<Throwable> causes = new ArrayList<>();
        Set<Throwable> seen = Collections.newSetFromMap(new IdentityHashMap<>());
        for (Throwable cause = exception; cause != null && seen.add(cause); cause = cause.getCause()) {
            causes.add(cause);
        }
        return causes;
    }
}
