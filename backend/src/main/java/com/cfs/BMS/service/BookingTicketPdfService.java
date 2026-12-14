package com.cfs.BMS.service;

import com.cfs.BMS.entity.Booking;
import com.cfs.BMS.entity.Show;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import com.google.zxing.common.BitMatrix;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.text.Normalizer;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class BookingTicketPdfService {
    private static final PDType1Font REGULAR = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
    private static final PDType1Font BOLD = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
    private static final DateTimeFormatter SHOW_DATE = DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy");

    public byte[] createTicket(Booking booking) throws IOException, com.google.zxing.WriterException {
        Show show = booking.getShow();
        String bookingCode = "TIX-" + String.format("%06d", booking.getId());
        String seats = booking.getSeats().stream().map(seat -> seat.getSeatNumber()).collect(Collectors.joining(", "));
        String city = show.getScreen().getTheater().getCity() == null
                ? "" : show.getScreen().getTheater().getCity().getName();
        String qrPayload = "{\"app\":\"Tixify\",\"token\":\"" + booking.getTicketToken() + "\"}";

        BitMatrix qrMatrix = new QRCodeWriter().encode(
                qrPayload,
                BarcodeFormat.QR_CODE,
                320,
                320,
                Map.of(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.H, EncodeHintType.MARGIN, 1)
        );
        BufferedImage qrImage = toImage(qrMatrix);

        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(PDRectangle.A5);
            document.addPage(page);
            try (PDPageContentStream content = new PDPageContentStream(document, page)) {
                content.setNonStrokingColor(new Color(15, 16, 21));
                content.addRect(0, 0, page.getMediaBox().getWidth(), page.getMediaBox().getHeight());
                content.fill();

                content.setNonStrokingColor(new Color(28, 29, 36));
                content.addRect(18, 18, 384, 559);
                content.fill();
                text(content, BOLD, 22, new Color(255, 65, 103), 36, 548, "TIXIFY");
                text(content, BOLD, 9, new Color(185, 187, 199), 307, 553, "MOVIE TICKET");
                line(content, 36, 532, 384, 532, new Color(70, 71, 82));

                text(content, REGULAR, 8, new Color(0, 229, 255), 36, 508, "ADMIT ONE  /  BOOKING CONFIRMED");
                text(content, BOLD, 19, Color.WHITE, 36, 478, show.getMovie().getTitle());
                text(content, REGULAR, 10, new Color(205, 207, 216), 36, 458,
                        show.getScreen().getTheater().getName() + (city.isBlank() ? "" : " · " + city));

                line(content, 36, 439, 384, 439, new Color(70, 71, 82));
                field(content, "DATE", show.getShowDate().format(SHOW_DATE), 36, 411);
                field(content, "SHOWTIME", show.getStartTime().toString(), 220, 411);
                field(content, "SCREEN", show.getScreen().getName(), 36, 360);
                field(content, "SEATS", seats, 220, 360);

                line(content, 36, 330, 384, 330, new Color(70, 71, 82));
                text(content, REGULAR, 8, new Color(153, 156, 169), 36, 306, "BOOKING REFERENCE");
                text(content, BOLD, 17, Color.WHITE, 36, 281, bookingCode);
                text(content, REGULAR, 9, new Color(205, 207, 216), 36, 256, "GUEST");
                text(content, BOLD, 11, Color.WHITE, 36, 239, booking.getUser().getName());

                text(content, REGULAR, 8, new Color(153, 156, 169), 36, 192, "TOTAL PAID");
                text(content, BOLD, 16, new Color(0, 229, 255), 36, 169,
                        "INR " + String.format("%.2f", booking.getTotalPrice()));
                text(content, REGULAR, 8, new Color(153, 156, 169), 36, 112,
                        "Single entry only. Show this QR code at the cinema entrance.");

                content.setNonStrokingColor(Color.WHITE);
                content.addRect(267, 111, 112, 112);
                content.fill();
                PDImageXObject qr = LosslessFactory.createFromImage(document, qrImage);
                content.drawImage(qr, 273, 117, 100, 100);
                text(content, BOLD, 7, new Color(0, 229, 255), 286, 98, "SCAN AT ENTRANCE");
            }
            document.save(output);
            return output.toByteArray();
        }
    }

    private static BufferedImage toImage(BitMatrix matrix) {
        BufferedImage image = new BufferedImage(matrix.getWidth(), matrix.getHeight(), BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < matrix.getHeight(); y++) {
            for (int x = 0; x < matrix.getWidth(); x++) {
                image.setRGB(x, y, matrix.get(x, y) ? Color.BLACK.getRGB() : Color.WHITE.getRGB());
            }
        }
        return image;
    }

    private static void field(PDPageContentStream content, String label, String value, float x, float y) throws IOException {
        text(content, REGULAR, 8, new Color(153, 156, 169), x, y, label);
        text(content, BOLD, 11, Color.WHITE, x, y - 20, value);
    }

    private static void line(PDPageContentStream content, float x1, float y1, float x2, float y2, Color color) throws IOException {
        content.setStrokingColor(color);
        content.setLineWidth(.8f);
        content.moveTo(x1, y1);
        content.lineTo(x2, y2);
        content.stroke();
    }

    private static void text(PDPageContentStream content, PDType1Font font, float size, Color color,
                             float x, float y, String value) throws IOException {
        content.beginText();
        content.setFont(font, size);
        content.setNonStrokingColor(color);
        content.newLineAtOffset(x, y);
        content.showText(pdfSafe(value));
        content.endText();
    }

    private static String pdfSafe(String value) {
        String normalized = Normalizer.normalize(value == null ? "" : value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return normalized.replaceAll("[^\\x20-\\x7E]", "?");
    }
}
