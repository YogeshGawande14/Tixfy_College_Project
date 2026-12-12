package com.codeduo.tixify.repository;

import com.codeduo.tixify.entity.MovieVote;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

/** Repository for movie votes in group discussions. */
public interface MovieVoteRepository extends JpaRepository<MovieVote, Integer> {
    List<MovieVote> findByDiscussionId(Integer discussionId);
    Optional<MovieVote> findByDiscussionIdAndUserId(Integer discussionId, Integer userId);
}
