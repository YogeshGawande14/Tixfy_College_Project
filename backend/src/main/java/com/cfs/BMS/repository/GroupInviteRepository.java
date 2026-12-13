package com.cfs.BMS.repository;

import com.cfs.BMS.entity.GroupInvite;
import com.cfs.BMS.entity.GroupInviteStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GroupInviteRepository extends JpaRepository<GroupInvite, Long> {
    boolean existsByGroupIdAndRecipientIdAndStatus(Long groupId, Long recipientId, GroupInviteStatus status);
    List<GroupInvite> findByRecipientIdAndStatusOrderByCreatedAtDesc(Long recipientId, GroupInviteStatus status);
}
