package com.cfs.BMS.repository;

import com.cfs.BMS.entity.GroupPollVote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GroupPollVoteRepository extends JpaRepository<GroupPollVote, Long> {
    Optional<GroupPollVote> findByPollIdAndUserId(Long pollId, Long userId);
    List<GroupPollVote> findByPollId(Long pollId);
    long countByOptionId(Long optionId);
}
