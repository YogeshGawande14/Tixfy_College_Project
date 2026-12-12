package com.codeduo.tixify.repository;

import com.codeduo.tixify.entity.SeatLock;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;

/** Repository for temporary seat locks. */
public interface SeatLockRepository extends JpaRepository<SeatLock, Integer> {
    List<SeatLock> findByShowIdAndStatusAndExpiresAtAfter(Integer showId, String status, LocalDateTime now);
    List<SeatLock> findByShowIdAndUserIdAndStatus(Integer showId, Integer userId, String status);
    List<SeatLock> findByStatusAndExpiresAtBefore(String status, LocalDateTime now);
}
