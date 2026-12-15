package com.cfs.BMS.service;

import com.cfs.BMS.dto.LoginRequest;
import com.cfs.BMS.dto.PortalLoginResponse;
import com.cfs.BMS.entity.Theater;
import com.cfs.BMS.entity.User;
import com.cfs.BMS.enums.TheaterStatus;
import com.cfs.BMS.repository.TheaterRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class PortalAuthService {
    private final UserService userService;
    private final TheaterRepository theaterRepository;
    private final PortalSessionService sessionService;

    @Transactional
    public PortalLoginResponse login(LoginRequest request) {
        User user = userService.login(request);
        String role = PortalSessionService.normalizeRole(user.getRole());
        if (!"SUPER_ADMIN".equals(role) && !"THEATRE_ADMIN".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "This account has no staff portal access. Sign in through Customer Login.");
        }
        if ("SUPER_ADMIN".equals(role) && !"SUPER_ADMIN".equals(user.getRole())) {
            user.setRole("SUPER_ADMIN");
        }
        if ("THEATRE_ADMIN".equals(role)) {
            Theater theatre = theaterRepository.findByManagerId(user.getId()).orElseThrow(() ->
                    new ResponseStatusException(HttpStatus.FORBIDDEN,
                            "No theatre is linked to this manager account. Contact Tixify support."));
            TheaterStatus status = theatre.getStatus();
            if (status != TheaterStatus.ACTIVE || theatre.getCity() == null || !theatre.getCity().isActive()) {
                String message = status == TheaterStatus.PENDING
                        ? "Your theatre application is waiting for Tixify review."
                        : status == TheaterStatus.REJECTED
                            ? "Your theatre application was rejected. Contact Tixify support for details."
                            : theatre.getCity() != null && !theatre.getCity().isActive()
                                ? "This theatre is in a suspended city. Contact Tixify support."
                                : "This theatre account is suspended. Contact Tixify support.";
                throw new ResponseStatusException(HttpStatus.LOCKED, message);
            }
        }
        return sessionService.create(user);
    }
}
