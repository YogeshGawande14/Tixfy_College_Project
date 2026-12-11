package com.codeduo.tixify.repository;

import com.codeduo.tixify.entity.Seat;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

/** Repository for accessing SEATS table. */
public interface SeatRepository extends JpaRepository<Seat, Integer> {
    List<Seat> findByScreenId(Integer screenId);
}
