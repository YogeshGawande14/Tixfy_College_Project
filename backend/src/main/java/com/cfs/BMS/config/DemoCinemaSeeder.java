package com.cfs.BMS.config;

import com.cfs.BMS.entity.*;
import com.cfs.BMS.enums.SeatType;
import com.cfs.BMS.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/** Creates predictable, duplicate-safe local cinema data for every seeded Maharashtra city. */
@Component
@Order(2)
@RequiredArgsConstructor
@ConditionalOnProperty(name = "tixify.demo-data.enabled", havingValue = "true", matchIfMissing = true)
public class DemoCinemaSeeder implements CommandLineRunner {
    private static final String DEMO_THEATER = "Tixify Demo Cinema";
    private static final List<LocalTime> SHOWTIMES = List.of(
            LocalTime.of(9, 30), LocalTime.of(12, 30), LocalTime.of(15, 30),
            LocalTime.of(18, 30), LocalTime.of(21, 0)
    );
    private static final List<DemoMovie> SAMPLE_MOVIES = List.of(
            new DemoMovie("Demo: Mumbai Nights", "Drama", "Marathi"),
            new DemoMovie("Demo: The Last Train", "Thriller", "Hindi"),
            new DemoMovie("Demo: Monsoon Letters", "Romance", "English"),
            new DemoMovie("Demo: Deccan Chase", "Action", "Telugu"),
            new DemoMovie("Demo: Blue Horizon", "Adventure", "Tamil")
    );

    private final CityRepository cityRepository;
    private final MovieRepository movieRepository;
    private final TheaterRepository theaterRepository;
    private final ScreenRepository screenRepository;
    private final SeatRepository seatRepository;
    private final ShowRepository showRepository;

    @Override
    public void run(String... args) {
        seedSampleMovies();
        List<Movie> movies = movieRepository.findAll();
        if (movies.isEmpty()) return;

        List<City> cities = cityRepository.findAll();
        LocalDate firstShowDate = LocalDate.now().plusDays(1);
        for (City city : cities) {
            Theater theater = ensureDemoTheater(city);
            int requiredScreenCount = Math.max(1, (movies.size() + SHOWTIMES.size() - 1) / SHOWTIMES.size());
            List<Screen> screens = ensureDemoScreens(theater, requiredScreenCount);
            screens.forEach(this::ensureDemoSeats);

            for (int movieIndex = 0; movieIndex < movies.size(); movieIndex++) {
                Movie movie = movies.get(movieIndex);
                Screen screen = screens.get(movieIndex / SHOWTIMES.size());
                LocalTime startTime = SHOWTIMES.get(movieIndex % SHOWTIMES.size());
                for (int day = 0; day < 7; day++) {
                    LocalDate date = firstShowDate.plusDays(day);
                    if (showRepository.existsByScreenIdAndMovieIdAndShowDateAndStartTime(
                            screen.getId(), movie.getId(), date, startTime)) continue;
                    showRepository.save(Show.builder()
                            .movie(movie)
                            .screen(screen)
                            .showDate(date)
                            .startTime(startTime)
                            .ticketPrice(180.0)
                            .build());
                }
            }
        }
    }

    private void seedSampleMovies() {
        for (DemoMovie sample : SAMPLE_MOVIES) {
            if (movieRepository.existsByTitleIgnoreCase(sample.title())) continue;
            movieRepository.save(Movie.builder()
                    .title(sample.title())
                    .description("A Tixify sample film for testing city-wise showtimes and seat booking.")
                    .genre(sample.genre())
                    .language(sample.language())
                    .durationMinutes(125)
                    .rating(7.5)
                    .releaseDate(LocalDate.now().minusDays(30))
                    .build());
        }
    }

    private Theater ensureDemoTheater(City city) {
        return theaterRepository.findByCityId(city.getId()).stream()
                .filter(theater -> DEMO_THEATER.equalsIgnoreCase(theater.getName()))
                .findFirst()
                .orElseGet(() -> theaterRepository.save(Theater.builder()
                        .name(DEMO_THEATER)
                        .address(city.getName() + ", Maharashtra - Tixify sample venue")
                        .city(city)
                        .build()));
    }

    private List<Screen> ensureDemoScreens(Theater theater, int requiredCount) {
        List<Screen> screens = new ArrayList<>(screenRepository.findByTheaterId(theater.getId()));
        for (int index = 1; index <= requiredCount; index++) {
            String name = "Demo Screen " + index;
            if (screens.stream().anyMatch(screen -> name.equalsIgnoreCase(screen.getName()))) continue;
            Screen screen = screenRepository.save(Screen.builder()
                    .name(name)
                    .totalSeats(50)
                    .theater(theater)
                    .build());
            screens.add(screen);
        }
        return screens.stream()
                .filter(screen -> screen.getName() != null && screen.getName().startsWith("Demo Screen "))
                .sorted(java.util.Comparator.comparing(Screen::getName))
                .limit(requiredCount)
                .toList();
    }

    private void ensureDemoSeats(Screen screen) {
        if (seatRepository.countByScreenId(screen.getId()) > 0) return;
        List<Seat> seats = new ArrayList<>();
        for (int rowIndex = 0; rowIndex < 5; rowIndex++) {
            String row = String.valueOf((char) ('A' + rowIndex));
            for (int column = 1; column <= 10; column++) {
                seats.add(Seat.builder()
                        .seatNumber(row + column)
                        .row(row)
                        .col(column)
                        .seatType(SeatType.REGULAR)
                        .screen(screen)
                        .build());
            }
        }
        seatRepository.saveAll(seats);
    }

    private record DemoMovie(String title, String genre, String language) { }
}