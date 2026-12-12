package com.cfs.BMS.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class ApplicationController {
    @GetMapping("/")
    public Map<String, String> home() {
        return Map.of("application", "Tixify", "status", "running", "api", "/api", "health", "/health");
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of("application", "Tixify", "status", "UP"));
    }
}
