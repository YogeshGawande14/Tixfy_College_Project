package com.cfs.BMS.service;


import com.cfs.BMS.dto.TheaterRequest;
import com.cfs.BMS.entity.City;
import com.cfs.BMS.entity.Theater;
import com.cfs.BMS.enums.TheaterStatus;
import com.cfs.BMS.dto.TheatreRegistrationRequest;
import com.cfs.BMS.dto.TheatreRegistrationResponse;
import com.cfs.BMS.repository.TheaterRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TheaterService {

    private final TheaterRepository theaterRepository;
    private final CityService cityService;
    private final UserService userService;


    public Theater addTheater(TheaterRequest request)
    {
        City city=cityService.getCityById(request.getCityId());
        Theater theater=Theater.builder()
                .name(request.getName())
                .address(request.getAddress())
                .city(city)
                .build();
        return theaterRepository.save(theater);
    }

    @Transactional
    public TheatreRegistrationResponse registerTheatre(TheatreRegistrationRequest request) {
        if (request == null || blank(request.theatreName()) || request.cityId() == null
                || blank(request.address()) || blank(request.licenseNumber())
                || request.totalScreens() == null || request.totalScreens() < 1 || request.totalScreens() > 100
                || request.seatingCapacity() == null || request.seatingCapacity() < request.totalScreens()
                || blank(request.managerName()) || blank(request.managerEmail()) || blank(request.managerPhone())
                || blank(request.password()) || request.password().length() < 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Complete all theatre and manager details. Password must have at least 8 characters.");
        }
        String license = request.licenseNumber().trim();
        if (theaterRepository.existsByLicenseNumberIgnoreCase(license)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This theatre license is already registered.");
        }
        var manager = userService.registerTheatreManager(request.managerName(), request.managerEmail(),
                request.managerPhone(), request.password());
        Theater theatre = Theater.builder()
                .name(request.theatreName().trim())
                .address(request.address().trim())
                .city(cityService.getCityById(request.cityId()))
                .licenseNumber(license)
                .totalScreens(request.totalScreens())
                .seatingCapacity(request.seatingCapacity())
                .status(TheaterStatus.PENDING)
                .manager(manager)
                .build();
        theatre = theaterRepository.save(theatre);
        return new TheatreRegistrationResponse(theatre.getId(), theatre.getName(),
                theatre.getStatus().name(), theatre.getCreatedAt(), manager.getEmail());
    }

    public List<Theater> getAllTheaters()
    {
        return theaterRepository.findByStatusOrderByCreatedAtDesc(TheaterStatus.ACTIVE).stream()
                .filter(theater -> theater.getCity() != null && theater.getCity().isActive()).toList();
    }

    public Theater getTheaterById(Long id)
    {
        Theater theater = theaterRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Theatre not found."));
        if (theater.getStatus() != TheaterStatus.ACTIVE || theater.getCity() == null || !theater.getCity().isActive())
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Theatre not found");
        return theater;

    }

    public List<Theater> getTheaterByCity(Long cityId)
    {
        return cityService.getCityById(cityId).isActive()
                ? theaterRepository.findByStatusAndCityId(TheaterStatus.ACTIVE, cityId) : List.of();
    }

    private boolean blank(String value) { return value == null || value.isBlank(); }
}
