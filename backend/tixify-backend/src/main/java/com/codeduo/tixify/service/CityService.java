package com.codeduo.tixify.service;

import com.codeduo.tixify.entity.City;
import com.codeduo.tixify.repository.CityRepository;
import org.springframework.stereotype.Service;
import java.util.List;

/** Business logic for cities. */
@Service
public class CityService {

    private final CityRepository cityRepository;

    public CityService(CityRepository cityRepository) {
        this.cityRepository = cityRepository;
    }

    public List<City> getAllCities() {
        return cityRepository.findAll();
    }
}
