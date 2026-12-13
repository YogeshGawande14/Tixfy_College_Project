package com.cfs.BMS.repository;

import com.cfs.BMS.entity.GroupPollOption;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GroupPollOptionRepository extends JpaRepository<GroupPollOption, Long> {
    List<GroupPollOption> findByPollIdOrderByIdAsc(Long pollId);
    Optional<GroupPollOption> findByIdAndPollId(Long id, Long pollId);
}
