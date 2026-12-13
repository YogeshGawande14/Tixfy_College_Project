package com.cfs.BMS.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "watch_group_poll_votes", uniqueConstraints =
        @UniqueConstraint(name = "uk_group_poll_voter", columnNames = {"poll_id", "user_id"}))
@Getter
@Setter
@NoArgsConstructor
public class GroupPollVote {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "poll_id", nullable = false)
    private GroupPoll poll;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "option_id", nullable = false)
    private GroupPollOption option;

    @Column(nullable = false)
    private LocalDateTime votedAt;

    @PrePersist
    @PreUpdate
    void updateVotedAt() {
        votedAt = LocalDateTime.now();
    }
}
