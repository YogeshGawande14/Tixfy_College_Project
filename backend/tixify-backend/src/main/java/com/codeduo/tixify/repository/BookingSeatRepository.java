package com.codeduo.tixify.repository;

import com.codeduo.tixify.entity.BookingSeat;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

/** Repository for accessing BOOKING_SEATS table. */
public interface BookingSeatRepository extends JpaRepository<BookingSeat, Integer> {
    List<BookingSeat> findByBookingId(Integer bookingId);
    List<BookingSeat> findByBookingShowIdAndBookingStatusNot(Integer showId, String status);
}
