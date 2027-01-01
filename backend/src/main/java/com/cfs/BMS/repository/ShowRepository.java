package com.cfs.BMS.repository;

import com.cfs.BMS.entity.Show;
import com.cfs.BMS.entity.Theater;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface ShowRepository extends JpaRepository<Show,Long> {
    
  List<Show> findByMovieId(Long MovieId);
  List<Show> findByPromoSeatNumberIsNullAndShowDateGreaterThanEqual(LocalDate fromDate);
  List<Show> findByMovieIdAndShowDateGreaterThanEqualOrderByShowDateAscStartTimeAsc(Long movieId, LocalDate fromDate);
  List<Show> findByScreen_Theater_City_Id(Long cityId);
  boolean existsByMovieId(Long movieId);
  List<Show> findByScreenId(Long screenId);
  List<Show> findByMovieIdAndShowDate(Long movieId, LocalDate showDate);
  List<Show> findByMovieIdAndShowDateOrderByStartTimeAsc(Long movieId, LocalDate showDate);
  List<Show> findByScreenIdAndShowDate(Long screenId, LocalDate showDate);
  boolean existsByScreenIdAndMovieIdAndShowDateAndStartTime(Long screenId, Long movieId, LocalDate showDate, java.time.LocalTime startTime);
  List<Show> findByScreen_Theater_City_IdAndShowDateGreaterThanEqualOrderByShowDateAscStartTimeAsc(Long cityId, LocalDate fromDate);
  List<Show> findByScreen_Theater_IdOrderByShowDateAscStartTimeAsc(Long theaterId);
  List<Show> findByScreen_Theater_Id(Long theaterId);
  long countByScreen_Theater_IdAndShowDateGreaterThanEqual(Long theaterId, LocalDate fromDate);


}
