package com.cfs.BMS.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "tixify_payments")
@Getter
@Setter
@NoArgsConstructor
public class TixifyPayment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "payment_mode", nullable = false, length = 20)
    private String paymentMode = "TIXIFY_PAY";

    @Column(nullable = false, unique = true, length = 64)
    private String txnid;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 3)
    private String currency = "INR";

    @Column(nullable = false, length = 16)
    private String status = "SUCCESS";

    @Column(nullable = false, unique = true)
    private Long bookingId;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
