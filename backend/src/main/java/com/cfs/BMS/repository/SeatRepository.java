package com.cfs.BMS.repository;

import com.cfs.BMS.entity.Seat;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SeatRepository extends JpaRepository<Seat, Long> {

    List<Seat> findByScreenId(Long screenId);
    List<Seat> findByScreenIdIn(List<Long> screenIds);
    long countByScreenId(Long screenId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select seat from Seat seat where seat.id in :seatIds order by seat.id")
    List<Seat> findAllByIdsForUpdate(@Param("seatIds") List<Long> seatIds);
}
