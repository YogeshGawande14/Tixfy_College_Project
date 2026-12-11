package com.codeduo.tixify.service;

import com.codeduo.tixify.entity.Screen;
import com.codeduo.tixify.repository.ScreenRepository;
import org.springframework.stereotype.Service;
import java.util.List;

/** Business logic for screens. */
@Service
public class ScreenService {

    private final ScreenRepository screenRepository;

    public ScreenService(ScreenRepository screenRepository) {
        this.screenRepository = screenRepository;
    }

    public List<Screen> getScreensByTheater(Integer theaterId) {
        return screenRepository.findByTheaterId(theaterId);
    }
}
