package com.cfs.BMS.repository;

import com.cfs.BMS.entity.WatchGroup;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface WatchGroupRepository extends JpaRepository<WatchGroup, Long> {
    boolean existsByGroupCode(String groupCode);
    Optional<WatchGroup> findByGroupCode(String groupCode);
}
