package com.cfs.BMS.repository;

import com.cfs.BMS.entity.RazorpayPayment;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface RazorpayPaymentRepository extends JpaRepository<RazorpayPayment, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from RazorpayPayment p where p.bookingId = :bookingId")
    Optional<RazorpayPayment> findByBookingIdForUpdate(@Param("bookingId") Long bookingId);

    Optional<RazorpayPayment> findByBookingId(Long bookingId);
}
