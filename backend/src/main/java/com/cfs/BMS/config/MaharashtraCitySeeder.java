package com.cfs.BMS.config;

import com.cfs.BMS.entity.City;
import com.cfs.BMS.repository.CityRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.core.annotation.Order;

import java.util.List;

/** Adds Maharashtra city choices without replacing cities already stored by the admin. */
@Component
@RequiredArgsConstructor
@Order(1)
public class MaharashtraCitySeeder implements CommandLineRunner {

    private static final List<String> MAHARASHTRA_CITIES = List.of(
            "Mumbai", "Pune", "Nagpur", "Nashik", "Thane", "Navi Mumbai", "Pimpri-Chinchwad",
            "Chhatrapati Sambhajinagar", "Solapur", "Kolhapur", "Amravati", "Nanded", "Sangli",
            "Jalgaon", "Akola", "Latur", "Dhule", "Ahilyanagar", "Chandrapur", "Parbhani",
            "Jalna", "Beed", "Dharashiv", "Satara", "Ratnagiri", "Gondia", "Wardha", "Yavatmal",
            "Buldhana", "Washim", "Hingoli", "Gadchiroli", "Bhandara", "Sindhudurg", "Palghar", "Raigad",
            "Malegaon", "Bhiwandi", "Kalyan-Dombivli", "Mira-Bhayandar", "Vasai-Virar", "Panvel",
            "Ichalkaranji", "Baramati", "Bhusawal", "Nandurbar", "Karad", "Lonavala", "Sangamner",
            "Udgir", "Ambajogai", "Pandharpur", "Chiplun", "Alibag", "Gargoti", "Manmad"
    );

    private final CityRepository cityRepository;

    @Override
    public void run(String... args) {
        MAHARASHTRA_CITIES.stream()
                .filter(name -> !cityRepository.existsByNameIgnoreCase(name))
                .map(name -> City.builder().name(name).state("Maharashtra").build())
                .forEach(cityRepository::save);
    }
}
