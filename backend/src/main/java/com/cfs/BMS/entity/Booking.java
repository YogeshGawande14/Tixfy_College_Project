package com.cfs.BMS.entity;

import com.cfs.BMS.enums.BookingStatus;
import com.cfs.BMS.enums.PaymentStatus;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "bookings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id",nullable = false)
    private User user;

    @ManyToOne
    @JoinColumn(name="show_id",nullable = false)
    private Show show;

    @ManyToMany
    @JoinTable(
            name = "booking_seats",
            joinColumns=@JoinColumn(name = "booking_id"),
            inverseJoinColumns = @JoinColumn(name = "seat_id")
    )
    private List<Seat> seats;

    private Double totalPrice;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 20, columnDefinition = "varchar(20)")
    private BookingStatus status;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 20, columnDefinition = "varchar(20)")
    private PaymentStatus paymentStatus;

    @Column(unique = true)
    private String razorpayOrderId;

    @Column(unique = true)
    private String razorpayPaymentId;

    @Column(length = 128)
    private String razorpaySignature;

    @Column(length = 10)
    private String smsPhone;

    @Column(name = "ticket_token", unique = true, length = 64)
    private String ticketToken;

    @Column(name = "ticket_used_at")
    private LocalDateTime ticketUsedAt;

    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean refundReview;

    private LocalDateTime bookedAt;

    @PrePersist
    private void onCreate()
    {
        this.bookedAt=LocalDateTime.now();
        if(this.status==null)
        {
            this.status=BookingStatus.CONFIRMED;
        }
    }

}
