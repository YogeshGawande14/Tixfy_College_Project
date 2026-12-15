package com.cfs.BMS.service;

import com.cfs.BMS.entity.City;
import com.cfs.BMS.repository.CityRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CityService {

    private final CityRepository cityRepository;

    public City addCity(City city)
    {
        if (city.getName() == null || city.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "City name is required");
        }
        city.setName(city.getName().trim());
        if (cityRepository.existsByNameIgnoreCase(city.getName())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This city is already available");
        }
        return cityRepository.save(city);
    }

    public List<City> getAllCities()
    {
        return cityRepository.findAll();
    }

    public City getCityById(Long id)
    {
        return cityRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "City not found."));
    }
}
