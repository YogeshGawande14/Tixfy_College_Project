package com.cfs.BMS.entity;

import com.cfs.BMS.enums.TheaterStatus;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "theaters")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Theater {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String address;

    @ManyToOne
    @JoinColumn(name = "city_id", nullable = false)
    private City city;

    @Column(length = 100, unique = true)
    @JsonIgnore
    private String licenseNumber;

    private Integer totalScreens;

    private Integer seatingCapacity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20, columnDefinition = "varchar(20) default 'ACTIVE'")
    private TheaterStatus status;

    @Column(length = 500)
    private String rejectionReason;

    @Column(length = 500)
    private String suspensionReason;

    private LocalDateTime suspendedAt;

    private Long suspendedByAdminId;

    private LocalDateTime createdAt;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "manager_id", unique = true)
    @JsonIgnore
    private User manager;

    @PrePersist
    void onCreate() {
        if (status == null) status = TheaterStatus.ACTIVE;
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
