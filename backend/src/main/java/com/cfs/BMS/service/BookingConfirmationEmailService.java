package com.cfs.BMS.service;

import com.cfs.BMS.entity.Booking;
import com.cfs.BMS.entity.Screen;
import com.cfs.BMS.entity.Show;
import com.cfs.BMS.entity.Theater;
import jakarta.mail.internet.MimeMessage;
import org.springframework.core.io.ByteArrayResource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeFormatter;
import java.util.stream.Collectors;

@Service
@ConditionalOnProperty(prefix = "tixify.email", name = "enabled", havingValue = "true")
public class BookingConfirmationEmailService {
    private static final Logger log = LoggerFactory.getLogger(BookingConfirmationEmailService.class);
    private final JavaMailSender mailSender;
    private final BookingTicketPdfService ticketPdfService;
    private final String fromAddress;
    private final String username;
    private final String password;

    public BookingConfirmationEmailService(JavaMailSender mailSender,
                                           BookingTicketPdfService ticketPdfService,
                                           @Value("${tixify.email.from:}") String fromAddress,
                                           @Value("${spring.mail.username:}") String username,
                                           @Value("${spring.mail.password:}") String password) {
        this.mailSender = mailSender;
        this.ticketPdfService = ticketPdfService;
        this.fromAddress = fromAddress;
        this.username = username;
        this.password = password;
    }

    public boolean isConfigured() {
        return username != null && !username.isBlank() && password != null && !password.isBlank();
    }

    public boolean sendConfirmation(Booking booking, String customMessage) {
        if (!isConfigured()) {
            log.warn("Booking email not sent: MAIL_USERNAME or MAIL_PASSWORD is not configured.");
            return false;
        }
        try {
            Show show = booking.getShow();
            Screen screen = show.getScreen();
            Theater theater = screen.getTheater();
            String seats = booking.getSeats().stream()
                    .map(seat -> seat.getSeatNumber())
                    .collect(Collectors.joining(", "));

            String bookingCode = "TIX-" + String.format("%06d", booking.getId());
            String body = "Hi " + booking.getUser().getName() + ",\n\n"
                    + "Your Tixify booking is confirmed.\n\n"
                    + "Booking reference: " + bookingCode + "\n"
                    + "Movie: " + show.getMovie().getTitle() + "\n"
                    + "Theatre: " + theater.getName() + "\n"
                    + "Screen: " + screen.getName() + "\n"
                    + "Date: " + show.getShowDate().format(DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy")) + "\n"
                    + "Time: " + show.getStartTime() + "\n"
                    + "Seats: " + seats + "\n"
                    + "Total: ₹" + String.format("%.2f", booking.getTotalPrice()) + "\n\n"
                    + "Your ticket PDF, including the entry QR code, is attached.\n";
            if (customMessage != null && !customMessage.isBlank()) {
                body += "\nYour message:\n" + customMessage.strip() + "\n";
            }

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            if (fromAddress != null && !fromAddress.isBlank()) helper.setFrom(fromAddress);
            helper.setTo(booking.getUser().getEmail());
            helper.setSubject("Tixify booking confirmed · " + bookingCode);
            helper.setText(body);
            byte[] ticketPdf = ticketPdfService.createTicket(booking);
            helper.addAttachment("Tixify-Ticket-" + bookingCode + ".pdf",
                    new ByteArrayResource(ticketPdf), "application/pdf");
            mailSender.send(message);
            return true;
        } catch (Exception exception) {
            log.warn("Could not send confirmation email for booking {} ({}). {}",
                    booking.getId(), exception.getClass().getSimpleName(), SmtpFailureHint.forException(exception));
            return false;
        }
    }
}
