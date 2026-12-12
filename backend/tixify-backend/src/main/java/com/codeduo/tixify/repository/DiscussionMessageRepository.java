package com.codeduo.tixify.repository;

import com.codeduo.tixify.entity.DiscussionMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

/** Repository for discussion chat messages. */
public interface DiscussionMessageRepository extends JpaRepository<DiscussionMessage, Integer> {
    List<DiscussionMessage> findByDiscussionIdOrderBySentAtAsc(Integer discussionId);
}
