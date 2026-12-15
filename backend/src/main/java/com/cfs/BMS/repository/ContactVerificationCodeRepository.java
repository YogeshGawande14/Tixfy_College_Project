package com.cfs.BMS.repository;

import com.cfs.BMS.entity.ContactVerificationCode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ContactVerificationCodeRepository extends JpaRepository<ContactVerificationCode, Long> {
    Optional<ContactVerificationCode> findByChannelAndDestination(String channel, String destination);
    Optional<ContactVerificationCode> findByChannelAndDestinationAndUser_IdAndConsumedFalse(
            String channel, String destination, Long userId);
}
