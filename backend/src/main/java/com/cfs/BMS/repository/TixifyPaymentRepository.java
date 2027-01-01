package com.cfs.BMS.repository;

import com.cfs.BMS.entity.TixifyPayment;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface TixifyPaymentRepository extends JpaRepository<TixifyPayment, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from TixifyPayment p where p.bookingId = :bookingId")
    Optional<TixifyPayment> findByBookingIdForUpdate(@Param("bookingId") Long bookingId);
}
