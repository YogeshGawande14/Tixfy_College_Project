package com.cfs.BMS.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.Map;

@RestController
public class ApplicationController {
    private final DataSource dataSource;

    public ApplicationController(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @GetMapping("/")
    public Map<String, String> home() {
        return Map.of("application", "Tixify", "status", "running", "api", "/api", "health", "/health");
    }

    @GetMapping({"/health", "/api/health"})
    public ResponseEntity<Map<String, String>> health() {
        try (Connection connection = dataSource.getConnection()) {
            if (connection.isValid(2)) {
                return ResponseEntity.ok(Map.of("application", "Tixify", "status", "UP", "database", "UP"));
            }
        } catch (SQLException ignored) {
            // Do not expose database credentials or connection details in the health response.
        }
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of("application", "Tixify", "status", "DOWN", "database", "DOWN"));
    }
}