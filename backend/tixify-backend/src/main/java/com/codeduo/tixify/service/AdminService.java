package com.codeduo.tixify.service;

import com.codeduo.tixify.entity.City;
import com.codeduo.tixify.entity.Movie;
import com.codeduo.tixify.entity.Theater;
import com.codeduo.tixify.entity.User;
import com.codeduo.tixify.repository.CityRepository;
import com.codeduo.tixify.repository.MovieRepository;
import com.codeduo.tixify.repository.TheaterRepository;
import com.codeduo.tixify.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

/** Business logic for Admin operations (users, movies, theaters). */
@Service
public class AdminService {

    private final UserService userService;
    private final UserRepository userRepository;
    private final MovieRepository movieRepository;
    private final TheaterRepository theaterRepository;
    private final CityRepository cityRepository;

    public AdminService(
            UserService userService,
            UserRepository userRepository,
            MovieRepository movieRepository,
            TheaterRepository theaterRepository,
            CityRepository cityRepository) {
        this.userService = userService;
        this.userRepository = userRepository;
        this.movieRepository = movieRepository;
        this.theaterRepository = theaterRepository;
        this.cityRepository = cityRepository;
    }

    public Map<String, Object> adminLogin(String email, String password) {
        User user = userService.authenticate(email, password);
        if (!"ADMIN".equalsIgnoreCase(user.getRole()) && !"SUPER_ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Super Admin role required");
        }
        return userService.toSafeResponse(user);
    }

    public Map<String, Object> addSuperAdmin(String name, String email, String password, String phone) {
        if (userRepository.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email is already registered");
        }
        User admin = new User();
        admin.setName(name);
        admin.setEmail(email);
        admin.setPassword(UserService.hashPassword(password));
        admin.setPhone(phone);
        admin.setRole("ADMIN");
        admin.setApprovalStatus("APPROVED");
        return userService.toSafeResponse(userRepository.save(admin));
    }

    public List<Map<String, Object>> getAllOwners() {
        return userRepository.findByRole("OWNER").stream().map(owner -> {
            List<String> theaterNames = theaterRepository.findByOwnerId(owner.getId()).stream()
                    .map(Theater::getName).toList();
            return Map.<String, Object>of(
                    "id", owner.getId(),
                    "name", owner.getName(),
                    "email", owner.getEmail(),
                    "phone", owner.getPhone() != null ? owner.getPhone() : "",
                    "approvalStatus", owner.getApprovalStatus(),
                    "theaters", theaterNames
            );
        }).toList();
    }

    public Map<String, Object> setOwnerApproval(Integer ownerId, String status) {
        User owner = userRepository.findById(ownerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Theatre Owner not found"));
        if (!"OWNER".equalsIgnoreCase(owner.getRole())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User is not a Theatre Owner");
        }
        owner.setApprovalStatus(status);
        return userService.toSafeResponse(userRepository.save(owner));
    }

    public List<Map<String, Object>> getAllUsers() {
        return userRepository.findAll().stream().map(userService::toSafeResponse).toList();
    }

    public void deleteUser(Integer id) {
        userRepository.deleteById(id);
    }

    public Movie addMovie(Movie movie) {
        return movieRepository.save(movie);
    }

    public Movie updateMovie(Integer id, Movie updated) {
        Movie existing = movieRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found"));
        if (updated.getTitle() != null) existing.setTitle(updated.getTitle());
        if (updated.getDescription() != null) existing.setDescription(updated.getDescription());
        if (updated.getGenre() != null) existing.setGenre(updated.getGenre());
        if (updated.getLanguage() != null) existing.setLanguage(updated.getLanguage());
        if (updated.getDurationMinutes() != null) existing.setDurationMinutes(updated.getDurationMinutes());
        if (updated.getRating() != null) existing.setRating(updated.getRating());
        if (updated.getReleaseDate() != null) existing.setReleaseDate(updated.getReleaseDate());
        if (updated.getPosterUrl() != null) existing.setPosterUrl(updated.getPosterUrl());
        return movieRepository.save(existing);
    }

    public void deleteMovie(Integer id) {
        movieRepository.deleteById(id);
    }

    public Theater addTheater(String name, String address, Integer cityId, Integer ownerId) {
        City city = cityRepository.findById(cityId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "City not found"));
        Theater theater = new Theater();
        theater.setName(name);
        theater.setAddress(address);
        theater.setCity(city);
        if (ownerId != null) {
            User owner = userRepository.findById(ownerId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Owner user not found"));
            theater.setOwner(owner);
        }
        return theaterRepository.save(theater);
    }

    public Theater updateTheater(Integer id, String name, String address) {
        Theater theater = theaterRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Theater not found"));
        if (name != null) theater.setName(name);
        if (address != null) theater.setAddress(address);
        return theaterRepository.save(theater);
    }

    public void deleteTheater(Integer id) {
        theaterRepository.deleteById(id);
    }
}
