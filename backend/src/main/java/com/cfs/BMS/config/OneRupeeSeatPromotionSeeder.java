package com.cfs.BMS.config;

import com.cfs.BMS.entity.Seat;
import com.cfs.BMS.entity.Show;
import com.cfs.BMS.repository.BookingRepository;
import com.cfs.BMS.repository.SeatRepository;
import com.cfs.BMS.repository.ShowRepository;
import com.cfs.BMS.service.SeatLayoutPolicyService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/** Assigns one available, ₹1 seat to each upcoming show. */
@Component
@Order(3)
@RequiredArgsConstructor
public class OneRupeeSeatPromotionSeeder implements CommandLineRunner {
    private static final int SHOW_BATCH_SIZE = 500;
    private static final int MAX_SEAT_HOLD_SECONDS = 1800;

    private final ShowRepository showRepository;
    private final SeatRepository seatRepository;
    private final BookingRepository bookingRepository;
    private final SeatLayoutPolicyService seatLayoutPolicyService;

    @Override
    @Transactional
    public void run(String... args) {
        List<Show> shows = showRepository.findByPromoSeatNumberIsNullAndShowDateGreaterThanEqual(LocalDate.now());
        if (shows.isEmpty()) return;

        List<Long> showIds = shows.stream().map(Show::getId).toList();
        Map<Long, Set<Long>> occupiedByShow = findOccupiedSeats(showIds);
        List<Long> screenIds = shows.stream().map(show -> show.getScreen().getId()).distinct().toList();
        Map<Long, List<Seat>> seatsByScreen = seatRepository.findByScreenIdIn(screenIds).stream()
                .collect(Collectors.groupingBy(seat -> seat.getScreen().getId()));

        List<Show> updated = new ArrayList<>();
        for (Show show : shows) {
            List<Seat> seats = seatsByScreen.getOrDefault(show.getScreen().getId(), List.of());
            String promoSeatNumber = seatLayoutPolicyService.choosePromoSeatNumber(
                    show.getScreen(), seats, occupiedByShow.getOrDefault(show.getId(), Set.of()));
            if (promoSeatNumber != null) {
                show.setPromoSeatNumber(promoSeatNumber);
                updated.add(show);
            }
        }
        if (!updated.isEmpty()) showRepository.saveAll(updated);
    }

    private Map<Long, Set<Long>> findOccupiedSeats(List<Long> showIds) {
        Map<Long, Set<Long>> occupiedByShow = new HashMap<>();
        LocalDateTime pendingSince = LocalDateTime.now().minusSeconds(MAX_SEAT_HOLD_SECONDS);
        for (int start = 0; start < showIds.size(); start += SHOW_BATCH_SIZE) {
            List<Long> batch = showIds.subList(start, Math.min(start + SHOW_BATCH_SIZE, showIds.size()));
            for (Object[] row : bookingRepository.findOccupiedSeatIdsByShowIds(batch, pendingSince)) {
                Long showId = ((Number) row[0]).longValue();
                Long seatId = ((Number) row[1]).longValue();
                occupiedByShow.computeIfAbsent(showId, ignored -> new HashSet<>()).add(seatId);
            }
        }
        return occupiedByShow;
    }
}
