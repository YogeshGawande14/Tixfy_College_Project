package com.codeduo.tixify.repository;

import com.codeduo.tixify.entity.Screen;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

/** Repository for accessing SCREENS table. */
public interface ScreenRepository extends JpaRepository<Screen, Integer> {
    List<Screen> findByTheaterId(Integer theaterId);
}
