package com.codeduo.tixify.repository;

import com.codeduo.tixify.entity.Theater;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

/** Repository for accessing THEATERS table. */
public interface TheaterRepository extends JpaRepository<Theater, Integer> {
    List<Theater> findByCityId(Integer cityId);
    List<Theater> findByOwnerId(Integer ownerId);
}
