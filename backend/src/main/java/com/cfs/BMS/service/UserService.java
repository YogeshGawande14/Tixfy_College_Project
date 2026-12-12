package com.cfs.BMS.service;

import com.cfs.BMS.dto.LoginRequest;
import com.cfs.BMS.dto.UserRequest;
import com.cfs.BMS.entity.User;
import com.cfs.BMS.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;


    //register

    public User register(UserRequest request)
    {
        if(userRepository.existsByEmail(request.getEmail()))
        {
            throw new RuntimeException("Email already exists: "+request.getEmail());
        }

        User user=User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(request.getPassword())
                .phone(request.getPhone())
                .role("USER")
                .build();
        return userRepository.save(user);

    }

    public boolean isAdminSetupAvailable() {
        return !userRepository.existsByRoleIgnoreCase("ADMIN");
    }

    public synchronized User registerFirstAdmin(UserRequest request) {
        if (!isAdminSetupAvailable()) {
            throw new RuntimeException("An admin account is already set up.");
        }
        if (request == null || request.getName() == null || request.getName().isBlank()
                || request.getEmail() == null || request.getEmail().isBlank()
                || request.getPassword() == null || request.getPassword().isBlank()) {
            throw new RuntimeException("Name, email, and password are required.");
        }
        String email = request.getEmail().trim();
        var existingUser = userRepository.findByEmail(email);
        if (existingUser.isPresent()) {
            User account = existingUser.get();
            if (!account.getPassword().equals(request.getPassword())) {
                throw new RuntimeException("An account with this email already exists. Enter its current password to make it the first admin.");
            }
            account.setRole("ADMIN");
            if (request.getPhone() != null && !request.getPhone().isBlank()) {
                account.setPhone(request.getPhone().trim());
            }
            return userRepository.save(account);
        }

        User admin = User.builder()
                .name(request.getName().trim())
                .email(email)
                .password(request.getPassword())
                .phone(request.getPhone())
                .role("ADMIN")
                .build();
        return userRepository.save(admin);
    }

    //login

    public User login(LoginRequest request)
    {
        User user=userRepository.findByEmail(request.getEmail())
                .orElseThrow(()->new RuntimeException("User not found with email: "+request.getEmail()));
        if(!user.getPassword().equals(request.getPassword()))
        {
            throw new RuntimeException("Invalid password");
        }
        return user;
    }

    public List<User> getAllUser(){
        return userRepository.findAll();
    }

    public User getUserById(Long id)
    {
        return userRepository.findById(id)
                .orElseThrow(()->new RuntimeException("User not found with email: "+id));
    }

}











