package com.codeduo.tixify.controller;

import com.codeduo.tixify.service.UserService;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

/** REST endpoints for customer registration and login. */
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/register")
    public Map<String, Object> register(@RequestBody Map<String, String> body) {
        return userService.register(
                body.get("name"),
                body.get("email"),
                body.get("password"),
                body.get("phone")
        );
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body) {
        return userService.login(body.get("email"), body.get("password"));
    }
}
