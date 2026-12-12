package com.cfs.BMS.service;


import com.cfs.BMS.dto.BookingReceiptResponse;
import com.cfs.BMS.dto.BookingCreatedResponse;
import com.cfs.BMS.dto.BookingEmailResponse;
import com.cfs.BMS.dto.BookingRequest;
import com.cfs.BMS.entity.*;
import com.cfs.BMS.enums.BookingStatus;
import com.cfs.BMS.repository.BookingRepository;
import com.cfs.BMS.repository.SeatRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final SeatRepository seatRepository;
    private final UserService userService;
    private final ShowService showService;
    private final ObjectProvider<BookingConfirmationEmailService> emailServiceProvider;

    @Transactional
    public BookingCreatedResponse createBooking(BookingRequest request)
    {
        User user=userService.getUserById(request.getUserId());
        Show show=showService.getShowById(request.getShowId());

        //check if any of the requested seat are already booked
        List<Long> alreadyBookedSeats=bookingRepository.findBookedSeatIdsByShowId(show.getId());
        for(Long seatId:request.getSeatIds())
        {
            if(alreadyBookedSeats.contains(seatId))
            {
                throw new RuntimeException("Seat with id "+seatId+" is already Booked");
            }
        }

        List<Seat> seats=seatRepository.findAllById(request.getSeatIds());
        if(seats.size()!=request.getSeatIds().size())
        {
            throw new RuntimeException("Some Seats Are Invalid");
        }

        double totalPrice=seats.size()*show.getTicketPrice();
        Booking booking=Booking.builder()
                .user(user)
                .show(show)
                .seats(seats)
                .totalPrice(totalPrice)
                .status(BookingStatus.CONFIRMED)
                .build();

        Booking savedBooking = bookingRepository.save(booking);
        return new BookingCreatedResponse(savedBooking.getId());
    }

    public Booking getBookingById(Long id)
    {
        return bookingRepository.findById(id)
                .orElseThrow(()->new RuntimeException("Booking not found with id: "+id));

    }

    @Transactional(readOnly = true)
    public BookingReceiptResponse getReceipt(Long bookingId, Long userId) {
        Booking booking = getBookingById(bookingId);
        if (booking.getUser() == null || !booking.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This receipt does not belong to the signed-in user");
        }

        Show show = booking.getShow();
        Screen screen = show.getScreen();
        Theater theater = screen.getTheater();
        return new BookingReceiptResponse(
                booking.getId(),
                "TIX-" + String.format("%06d", booking.getId()),
                booking.getUser().getName(),
                show.getMovie().getTitle(),
                theater.getName(),
                theater.getCity() == null ? "" : theater.getCity().getName(),
                screen.getName(),
                show.getShowDate(),
                show.getStartTime(),
                show.getEndTime(),
                booking.getSeats().stream().map(Seat::getSeatNumber).toList(),
                booking.getTotalPrice(),
                booking.getStatus() == null ? "CONFIRMED" : booking.getStatus().name(),
                booking.getBookedAt()
        );
    }

    @Transactional
    public BookingEmailResponse sendConfirmationEmail(Long bookingId, Long userId, String customMessage) {
        Booking booking = getBookingById(bookingId);
        if (booking.getUser() == null || !booking.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This booking does not belong to the signed-in user");
        }
        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only confirmed bookings can be emailed");
        }
        if (customMessage != null && customMessage.length() > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Custom email message must be 1000 characters or fewer");
        }

        BookingConfirmationEmailService emailService = emailServiceProvider.getIfAvailable();
        boolean emailSent = emailService != null && emailService.sendConfirmation(booking, customMessage);
        return new BookingEmailResponse(emailSent);
    }

    public List<Booking> getBookingByUser(Long userId)
    {
        return bookingRepository.findByUserId(userId);
    }

    @Transactional
    public Booking cancelbooking(Long bookingid)
    {
        Booking booking=getBookingById(bookingid);
        booking.setStatus(BookingStatus.CANCELLED);
        return bookingRepository.save(booking);
    }

    public List<Seat> getAvailableSeats(Long showId)
    {
        Show show=showService.getShowById(showId);
        List<Seat> allSeats=seatRepository.findByScreenId(show.getScreen().getId());
        List<Long> bookingSeatIds=bookingRepository.findBookedSeatIdsByShowId(showId);
        return allSeats.stream()
                .filter(seat -> !bookingSeatIds.contains(seat.getId()))
                .toList();
    }
}
