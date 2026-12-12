package com.codeduo.tixify.service;

import com.codeduo.tixify.entity.*;
import com.codeduo.tixify.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

/** Business logic for Theatre Owner operations. */
@Service
public class OwnerService {

    private final UserService userService;
    private final UserRepository userRepository;
    private final CityRepository cityRepository;
    private final TheaterRepository theaterRepository;
    private final ScreenRepository screenRepository;
    private final MovieRepository movieRepository;
    private final ShowRepository showRepository;
    private final BookingRepository bookingRepository;

    public OwnerService(
            UserService userService,
            UserRepository userRepository,
            CityRepository cityRepository,
            TheaterRepository theaterRepository,
            ScreenRepository screenRepository,
            MovieRepository movieRepository,
            ShowRepository showRepository,
            BookingRepository bookingRepository) {
        this.userService = userService;
        this.userRepository = userRepository;
        this.cityRepository = cityRepository;
        this.theaterRepository = theaterRepository;
        this.screenRepository = screenRepository;
        this.movieRepository = movieRepository;
        this.showRepository = showRepository;
        this.bookingRepository = bookingRepository;
    }

    @Transactional
    public Map<String, Object> registerOwnerAndTheater(
            String name, String email, String password, String phone,
            String theaterName, String theaterAddress, Integer cityId) {
        if (userRepository.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email is already registered");
        }
        City city = cityRepository.findById(cityId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "City not found"));

        User owner = new User();
        owner.setName(name);
        owner.setEmail(email);
        owner.setPassword(UserService.hashPassword(password));
        owner.setPhone(phone);
        owner.setRole("OWNER");
        owner.setApprovalStatus("PENDING");
        User savedOwner = userRepository.save(owner);

        Theater theater = new Theater();
        theater.setName(theaterName);
        theater.setAddress(theaterAddress);
        theater.setCity(city);
        theater.setOwner(savedOwner);
        theaterRepository.save(theater);

        return Map.of(
                "id", savedOwner.getId(),
                "email", savedOwner.getEmail(),
                "approvalStatus", "PENDING",
                "message", "Registration submitted. Waiting for Super Admin approval."
        );
    }

    public Map<String, Object> ownerLogin(String email, String password) {
        User user = userService.authenticate(email, password);
        if (!"OWNER".equalsIgnoreCase(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Theatre Owner role required");
        }
        if ("PENDING".equalsIgnoreCase(user.getApprovalStatus())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account is pending Super Admin approval");
        }
        if ("REJECTED".equalsIgnoreCase(user.getApprovalStatus())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account request was rejected by Super Admin");
        }
        return userService.toSafeResponse(user);
    }

    public Theater updateTheater(Integer theaterId, String name, String address) {
        Theater theater = theaterRepository.findById(theaterId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Theater not found"));
        if (name != null) theater.setName(name);
        if (address != null) theater.setAddress(address);
        return theaterRepository.save(theater);
    }

    public Screen addScreen(String name, Integer totalSeats, Integer theaterId) {
        Theater theater = theaterRepository.findById(theaterId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Theater not found"));
        Screen screen = new Screen();
        screen.setName(name);
        screen.setTotalSeats(totalSeats);
        screen.setTheater(theater);
        return screenRepository.save(screen);
    }

    public List<Show> getShows(Integer ownerId) {
        return ownerId != null ? showRepository.findByScreenTheaterOwnerId(ownerId) : showRepository.findAll();
    }

    public Show addShow(Integer movieId, Integer screenId, LocalDate showDate, LocalTime startTime, BigDecimal ticketPrice) {
        Movie movie = movieRepository.findById(movieId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found"));
        Screen screen = screenRepository.findById(screenId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Screen not found"));

        Show show = new Show();
        show.setMovie(movie);
        show.setScreen(screen);
        show.setShowDate(showDate);
        show.setStartTime(startTime);
        int duration = movie.getDurationMinutes() != null ? movie.getDurationMinutes() : 120;
        show.setEndTime(startTime.plusMinutes(duration));
        show.setTicketPrice(ticketPrice);
        return showRepository.save(show);
    }

    public List<Booking> getBookings(Integer ownerId) {
        return ownerId != null ? bookingRepository.findByShowScreenTheaterOwnerId(ownerId) : bookingRepository.findAll();
    }
}
