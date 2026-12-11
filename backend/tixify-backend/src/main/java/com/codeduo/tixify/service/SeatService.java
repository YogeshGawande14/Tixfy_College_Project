package com.codeduo.tixify.service;

import com.codeduo.tixify.entity.Seat;
import com.codeduo.tixify.repository.SeatRepository;
import org.springframework.stereotype.Service;
import java.util.List;

/** Business logic for seats. */
@Service
public class SeatService {

    private final SeatRepository seatRepository;

    public SeatService(SeatRepository seatRepository) {
        this.seatRepository = seatRepository;
    }

    public List<Seat> getSeatsByScreen(Integer screenId) {
        return seatRepository.findByScreenId(screenId);
    }
}
