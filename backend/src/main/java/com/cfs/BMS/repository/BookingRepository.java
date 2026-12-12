package com.cfs.BMS.repository;

import com.cfs.BMS.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByUserId(Long userId);
    List<Booking> findByShowId(Long showId);

    @Query("SELECT s.id FROM Booking b JOIN b.seats s WHERE b.show.id = :showId AND b.status = 'CONFIRMED'")
    List<Long> findBookedSeatIdsByShowId(@Param("showId") Long showId);

    @Query("SELECT COUNT(DISTINCT s.id) FROM Booking b JOIN b.seats s WHERE b.show.id = :showId AND b.status = 'CONFIRMED'")
    long countBookedSeatIdsByShowId(@Param("showId") Long showId);
}