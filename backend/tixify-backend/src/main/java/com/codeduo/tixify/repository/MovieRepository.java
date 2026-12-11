package com.codeduo.tixify.repository;

import com.codeduo.tixify.entity.Movie;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

/** Repository for accessing MOVIES table. */
public interface MovieRepository extends JpaRepository<Movie, Integer> {
    List<Movie> findByTitleContainingIgnoreCase(String title);
}
