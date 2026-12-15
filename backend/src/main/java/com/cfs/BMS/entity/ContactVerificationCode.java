package com.cfs.BMS.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "contact_verification_codes", uniqueConstraints = {
        @UniqueConstraint(name = "uk_contact_verification_destination", columnNames = {"channel", "destination"})
})
@Getter
@Setter
@NoArgsConstructor
public class ContactVerificationCode {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 10)
    private String channel;

    @Column(nullable = false, length = 254)
    private String destination;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false, length = 100)
    private String codeHash;

    @Column(nullable = false)
    private LocalDateTime requestedAt;

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    @Column(nullable = false)
    private int failedAttempts;

    @Column(nullable = false)
    private boolean consumed;
}
