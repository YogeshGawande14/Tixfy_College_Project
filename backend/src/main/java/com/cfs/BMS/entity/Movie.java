package com.cfs.BMS.entity;


import jakarta.persistence.*;
import lombok.*;
import com.cfs.BMS.enums.MovieStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "movies")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Movie {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;
    private String description;
    private String genre;
    private String language;
    private Integer durationMinutes;
    private Double rating;
    private LocalDate releaseDate;
    private String posterUrl;
    @Column(unique = true, length = 180)
    private String slug;
    private String wideBannerUrl;
    private String trailerUrl;
    private String certification;
    @Column(columnDefinition = "text")
    private String castCrewJson;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20, columnDefinition = "varchar(20) default 'ACTIVE'")
    @Builder.Default
    private MovieStatus status = MovieStatus.ACTIVE;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private MovieStatus statusBeforeSuspension;

    @Column(length = 500)
    private String suspensionReason;

    private LocalDateTime suspendedAt;

    private Long suspendedByAdminId;

    @PrePersist
    void onCreate() {
        if (status == null) status = MovieStatus.ACTIVE;
    }

}
