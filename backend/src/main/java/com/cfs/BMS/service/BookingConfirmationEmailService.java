package com.cfs.BMS.service;

import com.cfs.BMS.entity.Booking;
import com.cfs.BMS.entity.Screen;
import com.cfs.BMS.entity.Show;
import com.cfs.BMS.entity.Theater;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;
import java.util.stream.Collectors;

@Service
@ConditionalOnProperty(prefix = "tixify.email", name = "enabled", havingValue = "true")
@RequiredArgsConstructor
public class BookingConfirmationEmailService {
    private static final Logger log = LoggerFactory.getLogger(BookingConfirmationEmailService.class);
    private final EmailDeliveryService emailDeliveryService;
    private final BookingTicketPdfService ticketPdfService;

    public boolean isConfigured() {
        return emailDeliveryService.isConfigured();
    }

    public boolean sendConfirmation(Booking booking, String customMessage) {
        if (!isConfigured()) {
            log.warn("Booking email not sent: configure RESEND_API_KEY with MAIL_FROM, or SMTP credentials.");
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

            byte[] ticketPdf = ticketPdfService.createTicket(booking);
            return emailDeliveryService.send(booking.getUser().getEmail(),
                    "Tixify booking confirmed · " + bookingCode, body, null,
                    "Tixify-Ticket-" + bookingCode + ".pdf", ticketPdf, "application/pdf");
        } catch (Exception exception) {
            log.warn("Could not prepare or send confirmation email for booking {} ({}).",
                    booking.getId(), exception.getClass().getSimpleName());
            return false;
        }
    }
}
