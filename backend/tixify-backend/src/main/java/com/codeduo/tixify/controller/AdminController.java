package com.codeduo.tixify.controller;

import com.codeduo.tixify.entity.Movie;
import com.codeduo.tixify.entity.Theater;
import com.codeduo.tixify.service.AdminService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** REST endpoints for Admin dashboard operations. */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    public record TheaterRequest(String name, String address, Integer cityId, Integer ownerId) {}
    public record SuperAdminRequest(String name, String email, String password, String phone) {}

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body) {
        return adminService.adminLogin(body.get("email"), body.get("password"));
    }

    @PostMapping("/super-admins")
    public Map<String, Object> addSuperAdmin(@RequestBody SuperAdminRequest req) {
        return adminService.addSuperAdmin(req.name(), req.email(), req.password(), req.phone());
    }

    @GetMapping("/owners")
    public List<Map<String, Object>> getOwners() {
        return adminService.getAllOwners();
    }

    @PutMapping("/owners/{id}/approve")
    public Map<String, Object> approveOwner(@PathVariable Integer id) {
        return adminService.setOwnerApproval(id, "APPROVED");
    }

    @PutMapping("/owners/{id}/reject")
    public Map<String, Object> rejectOwner(@PathVariable Integer id) {
        return adminService.setOwnerApproval(id, "REJECTED");
    }

    @GetMapping("/users")
    public List<Map<String, Object>> getUsers() {
        return adminService.getAllUsers();
    }

    @DeleteMapping("/users/{id}")
    public void deleteUser(@PathVariable Integer id) {
        adminService.deleteUser(id);
    }

    @PostMapping("/movies")
    public Movie addMovie(@RequestBody Movie movie) {
        return adminService.addMovie(movie);
    }

    @PutMapping("/movies/{id}")
    public Movie updateMovie(@PathVariable Integer id, @RequestBody Movie movie) {
        return adminService.updateMovie(id, movie);
    }

    @DeleteMapping("/movies/{id}")
    public void deleteMovie(@PathVariable Integer id) {
        adminService.deleteMovie(id);
    }

    @PostMapping("/theaters")
    public Theater addTheater(@RequestBody TheaterRequest req) {
        return adminService.addTheater(req.name(), req.address(), req.cityId(), req.ownerId());
    }

    @PutMapping("/theaters/{id}")
    public Theater updateTheater(@PathVariable Integer id, @RequestBody TheaterRequest req) {
        return adminService.updateTheater(id, req.name(), req.address());
    }

    @DeleteMapping("/theaters/{id}")
    public void deleteTheater(@PathVariable Integer id) {
        adminService.deleteTheater(id);
    }
}
