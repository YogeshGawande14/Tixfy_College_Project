package com.cfs.BMS.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "watch_group_poll_options", uniqueConstraints =
        @UniqueConstraint(name = "uk_group_poll_option_label", columnNames = {"poll_id", "label"}))
@Getter
@Setter
@NoArgsConstructor
public class GroupPollOption {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "poll_id", nullable = false)
    private GroupPoll poll;

    @Column(nullable = false, length = 120)
    private String label;
}
