package com.codeduo.tixify.repository;

import com.codeduo.tixify.entity.MovieDiscussion;
import org.springframework.data.jpa.repository.JpaRepository;

/** Repository for friend movie discussions. */
public interface MovieDiscussionRepository extends JpaRepository<MovieDiscussion, Integer> {
}
