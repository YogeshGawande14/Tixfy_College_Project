package com.cfs.BMS.repository;

import com.cfs.BMS.entity.PasswordResetCode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PasswordResetCodeRepository extends JpaRepository<PasswordResetCode, Long> {
    Optional<PasswordResetCode> findByEmail(String email);
    Optional<PasswordResetCode> findByEmailAndUsedFalse(String email);
}
