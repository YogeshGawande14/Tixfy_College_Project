package com.cfs.BMS.repository;

import com.cfs.BMS.entity.GroupPoll;
import com.cfs.BMS.entity.GroupPollStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GroupPollRepository extends JpaRepository<GroupPoll, Long> {
    boolean existsByGroupIdAndStatus(Long groupId, GroupPollStatus status);
    Optional<GroupPoll> findByIdAndGroupId(Long id, Long groupId);
    List<GroupPoll> findByGroupIdOrderByCreatedAtDesc(Long groupId);
}
