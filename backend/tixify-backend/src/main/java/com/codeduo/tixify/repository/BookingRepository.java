package com.codeduo.tixify.repository;

import com.codeduo.tixify.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

/** Repository for accessing BOOKINGS table. */
public interface BookingRepository extends JpaRepository<Booking, Integer> {
    List<Booking> findByUserId(Integer userId);
    List<Booking> findByShowId(Integer showId);
    List<Booking> findByShowScreenTheaterOwnerId(Integer ownerId);
}
