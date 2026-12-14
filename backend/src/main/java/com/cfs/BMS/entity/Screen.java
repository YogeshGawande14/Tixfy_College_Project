package com.cfs.BMS.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "screens")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Screen {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name; //AUDI-1 AUDI-2

    private Integer totalSeats;

    @Column(name = "seat_layout_json", columnDefinition = "text")
    private String seatLayoutJson;

    @ManyToOne
    @JoinColumn(name = "theater_id",nullable = false)
    private Theater theater;

}
