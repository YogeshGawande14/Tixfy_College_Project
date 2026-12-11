package com.codeduo.tixify.config;

import com.codeduo.tixify.entity.*;
import com.codeduo.tixify.repository.*;
import com.codeduo.tixify.service.UserService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

/** Loads starter sample data when the database is empty so you can test right away. */
@Component
public class DataSeeder implements CommandLineRunner {

    private final CityRepository cityRepository;
    private final UserRepository userRepository;
    private final MovieRepository movieRepository;
    private final TheaterRepository theaterRepository;
    private final ScreenRepository screenRepository;
    private final SeatRepository seatRepository;
    private final ShowRepository showRepository;

    public DataSeeder(
            CityRepository cityRepository,
            UserRepository userRepository,
            MovieRepository movieRepository,
            TheaterRepository theaterRepository,
            ScreenRepository screenRepository,
            SeatRepository seatRepository,
            ShowRepository showRepository) {
        this.cityRepository = cityRepository;
        this.userRepository = userRepository;
        this.movieRepository = movieRepository;
        this.theaterRepository = theaterRepository;
        this.screenRepository = screenRepository;
        this.seatRepository = seatRepository;
        this.showRepository = showRepository;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0 || movieRepository.count() > 0) {
            return;
        }

        User customer = createUser("Demo Customer", "customer@tixify.com", "customer123", "9876543210", "CUSTOMER");
        createUser("Tixify Admin", "admin@tixify.com", "admin123", "9876543211", "ADMIN");
        User owner = createUser("Theatre Owner", "owner@tixify.com", "owner123", "9876543212", "OWNER");

        City pune = new City();
        pune.setName("Pune");
        pune.setState("Maharashtra");
        pune = cityRepository.save(pune);

        City mumbai = new City();
        mumbai.setName("Mumbai");
        mumbai.setState("Maharashtra");
        mumbai = cityRepository.save(mumbai);

        Theater theater1 = new Theater();
        theater1.setName("City Pride Kothrud");
        theater1.setAddress("Kothrud, Pune");
        theater1.setCity(pune);
        theater1.setOwner(owner);
        theater1 = theaterRepository.save(theater1);

        Theater theater2 = new Theater();
        theater2.setName("PVR Icon Lower Parel");
        theater2.setAddress("Phoenix Palladium, Mumbai");
        theater2.setCity(mumbai);
        theater2.setOwner(owner);
        theater2 = theaterRepository.save(theater2);

        Screen screen1 = createScreen("Screen 1", 20, theater1);
        Screen screen2 = createScreen("Screen 1", 20, theater2);

        createSeatsForScreen(screen1);
        createSeatsForScreen(screen2);

        Movie movie1 = createMovie("Inception", "A mind-bending sci-fi thriller about dreams within dreams.", "Sci-Fi", "English", 148, new BigDecimal("8.8"));
        Movie movie2 = createMovie("3 Idiots", "Three engineering friends navigate college life and dreams.", "Comedy / Drama", "Hindi", 170, new BigDecimal("8.4"));
        Movie movie3 = createMovie("Interstellar", "Explorers travel through a wormhole to save humanity.", "Sci-Fi / Adventure", "English", 169, new BigDecimal("8.7"));

        LocalDate today = LocalDate.now();
        createShow(movie1, screen1, today, LocalTime.of(18, 0), new BigDecimal("220.00"));
        createShow(movie2, screen1, today, LocalTime.of(21, 0), new BigDecimal("180.00"));
        createShow(movie3, screen2, today.plusDays(1), LocalTime.of(19, 30), new BigDecimal("250.00"));
    }

    private User createUser(String name, String email, String rawPassword, String phone, String role) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(UserService.hashPassword(rawPassword));
        user.setPhone(phone);
        user.setRole(role);
        return userRepository.save(user);
    }

    private Screen createScreen(String name, int totalSeats, Theater theater) {
        Screen screen = new Screen();
        screen.setName(name);
        screen.setTotalSeats(totalSeats);
        screen.setTheater(theater);
        return screenRepository.save(screen);
    }

    private void createSeatsForScreen(Screen screen) {
        for (String row : new String[]{"A", "B"}) {
            for (int col = 1; col <= 10; col++) {
                Seat seat = new Seat();
                seat.setSeatRow(row);
                seat.setSeatCol(col);
                seat.setSeatNumber(row + col);
                seat.setSeatType(row.equals("B") ? "PREMIUM" : "REGULAR");
                seat.setScreen(screen);
                seatRepository.save(seat);
            }
        }
    }

    private Movie createMovie(String title, String desc, String genre, String lang, int mins, BigDecimal rating) {
        Movie movie = new Movie();
        movie.setTitle(title);
        movie.setDescription(desc);
        movie.setGenre(genre);
        movie.setLanguage(lang);
        movie.setDurationMinutes(mins);
        movie.setRating(rating);
        movie.setReleaseDate(LocalDate.now());
        return movieRepository.save(movie);
    }

    private void createShow(Movie movie, Screen screen, LocalDate date, LocalTime start, BigDecimal price) {
        Show show = new Show();
        show.setMovie(movie);
        show.setScreen(screen);
        show.setShowDate(date);
        show.setStartTime(start);
        show.setEndTime(start.plusMinutes(movie.getDurationMinutes()));
        show.setTicketPrice(price);
        showRepository.save(show);
    }
}
