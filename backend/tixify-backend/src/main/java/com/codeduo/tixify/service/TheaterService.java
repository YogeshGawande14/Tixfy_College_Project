package com.codeduo.tixify.service;

import com.codeduo.tixify.entity.Theater;
import com.codeduo.tixify.repository.TheaterRepository;
import org.springframework.stereotype.Service;
import java.util.List;

/** Business logic for theaters. */
@Service
public class TheaterService {

    private final TheaterRepository theaterRepository;

    public TheaterService(TheaterRepository theaterRepository) {
        this.theaterRepository = theaterRepository;
    }

    public List<Theater> getAllTheaters() {
        return theaterRepository.findAll();
    }

    public List<Theater> getTheatersByCity(Integer cityId) {
        return theaterRepository.findByCityId(cityId);
    }
}
