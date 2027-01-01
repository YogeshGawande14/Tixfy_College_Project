package com.cfs.BMS.service;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

@Service
@ConditionalOnProperty(prefix = "tixify.email", name = "enabled", havingValue = "true")
@RequiredArgsConstructor
public class PasswordResetEmailService {
    private final EmailDeliveryService emailDeliveryService;

    public boolean isConfigured() {
        return emailDeliveryService.isConfigured();
    }

    public boolean sendCode(String email, String name, String code) {
        return emailDeliveryService.send(email, "Your Tixify password reset code",
                resetEmailText(name, code), resetEmailHtml(name, code), null, null, null);
    }

    public boolean sendRegistrationVerificationCode(String email, String name, String code) {
        String text = "Hi " + safeName(name) + ",\n\n"
                + "Your 6-digit Tixify verification code is: " + code + "\n\n"
                + "This code expires in 10 minutes and can be used once. "
                + "If you did not request this code, you can ignore this email.";
        return emailDeliveryService.send(email, "Verify your Tixify account", text,
                verificationEmailHtml(name, code), null, null, null);
    }

    private String resetEmailText(String name, String code) {
        return "Hi " + safeName(name) + ",\n\n"
                + "Your Tixify password reset code is: " + code + "\n\n"
                + "This code expires in 10 minutes and can only be used once. "
                + "If you did not request a password reset, you can ignore this email.";
    }

    private String resetEmailHtml(String name, String code) {
        return emailTemplate("Reset your password", "Use this one-time code to get back to your Tixify account.",
                code, "This code expires in <strong>10 minutes</strong> and can only be used once.",
                "If you did not request a password reset, you can safely ignore this email.", name);
    }

    private String verificationEmailHtml(String name, String code) {
        return emailTemplate("Verify your email", "One quick step to get your Tixify account ready.",
                code, "This code expires in <strong>10 minutes</strong> and can only be used once.",
                "If you did not create a Tixify account, you can ignore this email.", name);
    }

    private String emailTemplate(String heading, String description, String code, String expiry,
                                 String footer, String name) {
        String greeting = name == null || name.isBlank() ? "there" : escapeHtml(name.trim());
        String safeCode = escapeHtml(code);
        return "<!doctype html><html lang=\"en\"><head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"></head>"
                + "<body style=\"margin:0;background:#f3f6fc;font-family:Arial,Helvetica,sans-serif;color:#15213b;\">"
                + "<div style=\"display:none;max-height:0;overflow:hidden;opacity:0;\">Your Tixify one-time code: " + safeCode + "</div>"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"background:#f3f6fc;padding:36px 14px;\"><tr><td align=\"center\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"max-width:560px;background:#fff;border:1px solid #e4eaf4;border-radius:20px;overflow:hidden;\">"
                + "<tr><td style=\"padding:26px 32px;background:linear-gradient(120deg,#eef4ff,#f8faff);border-bottom:1px solid #e8eef8;\">"
                + "<div style=\"font-size:25px;font-weight:800;letter-spacing:-1px;color:#17264a;\"><span style=\"display:inline-block;background:#2458e8;color:white;border-radius:9px;padding:6px 9px;margin-right:8px;font-size:18px;\">T</span>Tixify</div>"
                + "<div style=\"margin:14px 0 0;color:#52627d;font-size:13px;letter-spacing:1.4px;font-weight:700;text-transform:uppercase;\">Your movie night starts here</div></td></tr>"
                + "<tr><td style=\"padding:32px;\"><p style=\"margin:0 0 8px;color:#53627a;font-size:15px;\">Hi " + greeting + ",</p>"
                + "<h1 style=\"font-size:27px;line-height:1.25;margin:0 0 12px;color:#14213d;\">" + heading + "</h1>"
                + "<p style=\"font-size:15px;line-height:1.65;color:#5b6980;margin:0 0 24px;\">" + description + "</p>"
                + "<div style=\"text-align:center;padding:23px 16px;background:#f4f7ff;border:1px solid #dce6ff;border-radius:16px;\"><div style=\"font-size:11px;font-weight:700;letter-spacing:1.8px;color:#627397;text-transform:uppercase;margin-bottom:12px;\">Your one-time code</div>"
                + "<div style=\"font-size:38px;line-height:1.2;font-weight:800;letter-spacing:10px;color:#2458e8;padding-left:10px;\">" + safeCode + "</div></div>"
                + "<p style=\"font-size:13px;line-height:1.6;color:#5b6980;margin:20px 0 0;\">" + expiry + "</p>"
                + "<div style=\"height:1px;background:#e9edf4;margin:24px 0 18px;\"></div>"
                + "<p style=\"font-size:12px;line-height:1.6;color:#77839a;margin:0;\">" + footer + "</p></td></tr>"
                + "</table><p style=\"font-size:11px;color:#8994a8;margin:16px 0 0;\">Tixify · Find your next favorite movie night</p>"
                + "</td></tr></table></body></html>";
    }

    private String safeName(String name) {
        return name == null || name.isBlank() ? "there" : name.trim();
    }

    private String escapeHtml(String value) {
        if (value == null) return "";
        return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("'", "&#39;");
    }
}
