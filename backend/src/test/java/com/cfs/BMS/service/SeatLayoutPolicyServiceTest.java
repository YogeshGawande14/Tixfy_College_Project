package com.cfs.BMS.service;

import com.cfs.BMS.entity.Screen;
import com.cfs.BMS.entity.Seat;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;

class SeatLayoutPolicyServiceTest {
    private final SeatLayoutPolicyService policy = new SeatLayoutPolicyService();

    @Test
    void promoSeatCostsOneRupeeAndOtherSeatsKeepTheShowPrice() {
        List<Seat> selected = List.of(seat(1L, "A1", "A", 1), seat(2L, "A2", "A", 2));

        BigDecimal total = policy.validateAndPrice(new Screen(), "a1", selected, 250.0);

        assertEquals(new BigDecimal("251.0"), total);
    }

    @Test
    void choosesAvailableA1FirstAndSkipsOccupiedOrBlockedSeats() {
        Screen screen = new Screen();
        screen.setSeatLayoutJson("{\"blockedSeats\":[\"A1\"]}");
        List<Seat> seats = List.of(seat(1L, "A1", "A", 1), seat(2L, "A2", "A", 2), seat(3L, "B1", "B", 1));

        assertEquals("A2", policy.choosePromoSeatNumber(screen, seats, Set.of(3L)));
    }

    private Seat seat(Long id, String code, String row, int column) {
        return Seat.builder().id(id).seatNumber(code).row(row).col(column).build();
    }
}
