package com.cfs.BMS.repository;

import com.cfs.BMS.entity.Screen;
import com.cfs.BMS.entity.Seat;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ScreenRepository extends JpaRepository<Screen,Long> {

  List<Screen> findByTheaterId(Long theaterId);
  long countByTheaterId(Long theaterId);
  @org.springframework.data.jpa.repository.Query("select coalesce(sum(s.totalSeats), 0) from Screen s where s.theater.id = :theaterId")
  long sumSeatsByTheaterId(@org.springframework.data.repository.query.Param("theaterId") Long theaterId);
}
