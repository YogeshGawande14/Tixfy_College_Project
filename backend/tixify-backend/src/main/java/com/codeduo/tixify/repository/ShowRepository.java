package com.codeduo.tixify.repository;

import com.codeduo.tixify.entity.Show;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

/** Repository for accessing SHOWS table. */
public interface ShowRepository extends JpaRepository<Show, Integer> {
    List<Show> findByMovieId(Integer movieId);
    List<Show> findByMovieIdAndShowDate(Integer movieId, LocalDate showDate);
    List<Show> findByScreenTheaterOwnerId(Integer ownerId);
}
