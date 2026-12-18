package com.cfs.BMS.repository;

import com.cfs.BMS.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.time.LocalDateTime;
import com.cfs.BMS.enums.PaymentStatus;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Booking b where b.id = :bookingId")
    java.util.Optional<Booking> findByIdForUpdate(@Param("bookingId") Long bookingId);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Booking b where b.ticketToken = :ticketToken")
    java.util.Optional<Booking> findByTicketTokenForUpdate(@Param("ticketToken") String ticketToken);

    List<Booking> findByUserId(Long userId);
    List<Booking> findByUserIdOrderByBookedAtDesc(Long userId);
    java.util.Optional<Booking> findByIdAndUserId(Long id, Long userId);
    List<Booking> findByShowId(Long showId);
    List<Booking> findByShow_Screen_Theater_IdOrderByBookedAtDesc(Long theaterId);
    long countByShow_Screen_Theater_Id(Long theaterId);
    @Query("select coalesce(sum(b.totalPrice), 0) from Booking b where b.show.screen.theater.id = :theaterId and b.paymentStatus = :status")
    Double sumRevenueByTheaterIdAndPaymentStatus(@Param("theaterId") Long theaterId,
                                                 @Param("status") PaymentStatus status);
    boolean existsByShowId(Long showId);

    @Query("SELECT s.id FROM Booking b JOIN b.seats s WHERE b.show.id = :showId AND b.status = 'CONFIRMED'")
    List<Long> findBookedSeatIdsByShowId(@Param("showId") Long showId);

    @Query("SELECT DISTINCT s.id FROM Booking b JOIN b.seats s WHERE b.show.id = :showId " +
            "AND (b.status = 'CONFIRMED' OR (b.status = 'PENDING' AND b.bookedAt > :pendingSince))")
    List<Long> findOccupiedSeatIdsByShowId(@Param("showId") Long showId,
                                           @Param("pendingSince") LocalDateTime pendingSince);

    @Query("SELECT b.show.id, s.id FROM Booking b JOIN b.seats s WHERE b.show.id IN :showIds " +
            "AND (b.status = 'CONFIRMED' OR (b.status = 'PENDING' AND b.bookedAt > :pendingSince))")
    List<Object[]> findOccupiedSeatIdsByShowIds(@Param("showIds") List<Long> showIds,
                                                 @Param("pendingSince") LocalDateTime pendingSince);

    @Query("SELECT COUNT(s.id) FROM Booking b JOIN b.seats s WHERE b.show.id = :showId " +
            "AND b.id <> :bookingId AND s.id IN :seatIds " +
            "AND (b.status = 'CONFIRMED' OR (b.status = 'PENDING' AND b.bookedAt > :pendingSince))")
    long countConflictingOccupiedSeats(@Param("showId") Long showId, @Param("bookingId") Long bookingId,
                                       @Param("seatIds") List<Long> seatIds,
                                       @Param("pendingSince") LocalDateTime pendingSince);

    @Query("SELECT COUNT(DISTINCT s.id) FROM Booking b JOIN b.seats s WHERE b.show.id = :showId AND b.status = 'CONFIRMED'")
    long countBookedSeatIdsByShowId(@Param("showId") Long showId);
}
