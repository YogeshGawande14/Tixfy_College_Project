package com.cfs.BMS.repository;

import com.cfs.BMS.entity.GroupMember;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GroupMemberRepository extends JpaRepository<GroupMember, Long> {
    boolean existsByGroupIdAndUserId(Long groupId, Long userId);
    java.util.List<GroupMember> findByGroupIdOrderByJoinedAtAsc(Long groupId);
}
