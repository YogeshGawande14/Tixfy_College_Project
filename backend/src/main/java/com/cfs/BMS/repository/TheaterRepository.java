package com.cfs.BMS.repository;

import com.cfs.BMS.entity.Theater;
import com.cfs.BMS.enums.TheaterStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TheaterRepository extends JpaRepository<Theater,Long> {

  List<Theater> findByCityId(Long cityId);
  List<Theater> findByStatusOrderByCreatedAtDesc(TheaterStatus status);
  List<Theater> findAllByOrderByCreatedAtDesc();
  List<Theater> findByStatusAndCityId(TheaterStatus status, Long cityId);
  Optional<Theater> findByManagerId(Long managerId);
  boolean existsByLicenseNumberIgnoreCase(String licenseNumber);
}
