package com.cfs.BMS.service;

import com.cfs.BMS.event.BookingSmsRequested;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class BookingSmsListener {
    private static final Logger log = LoggerFactory.getLogger(BookingSmsListener.class);
    private final SmsService smsService;

    public BookingSmsListener(SmsService smsService) {
        this.smsService = smsService;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void sendAfterBookingCommit(BookingSmsRequested event) {
        try {
            smsService.sendBookingConfirmationSms(event);
        } catch (Exception exception) {
            log.warn("Booking {} was confirmed, but its SMS could not be sent ({})",
                    event.bookingId(), exception.getClass().getSimpleName());
        }
    }
}
