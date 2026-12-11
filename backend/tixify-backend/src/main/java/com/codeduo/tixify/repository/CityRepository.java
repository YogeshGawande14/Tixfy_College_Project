package com.codeduo.tixify.repository;

import com.codeduo.tixify.entity.City;
import org.springframework.data.jpa.repository.JpaRepository;

/** Repository for accessing CITIES table. */
public interface CityRepository extends JpaRepository<City, Integer> {
}
