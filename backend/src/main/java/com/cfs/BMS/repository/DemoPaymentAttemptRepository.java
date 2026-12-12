package com.cfs.BMS.repository;

import com.cfs.BMS.entity.DemoPaymentAttempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DemoPaymentAttemptRepository extends JpaRepository<DemoPaymentAttempt, Long> {
    Optional<DemoPaymentAttempt> findByPaymentReference(String paymentReference);
}
