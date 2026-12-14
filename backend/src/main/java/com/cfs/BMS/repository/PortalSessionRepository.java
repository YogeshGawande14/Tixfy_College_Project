package com.cfs.BMS.repository;

import com.cfs.BMS.entity.PortalSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.Optional;

public interface PortalSessionRepository extends JpaRepository<PortalSession, Long> {
    Optional<PortalSession> findByTokenHashAndExpiresAtAfter(String tokenHash, LocalDateTime now);
    void deleteByTokenHash(String tokenHash);
    void deleteByUserId(Long userId);
}
