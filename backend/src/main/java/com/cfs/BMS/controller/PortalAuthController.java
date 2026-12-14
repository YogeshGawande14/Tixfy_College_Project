package com.cfs.BMS.controller;

import com.cfs.BMS.dto.LoginRequest;
import com.cfs.BMS.dto.PortalLoginResponse;
import com.cfs.BMS.security.PortalPrincipal;
import com.cfs.BMS.service.PortalAuthService;
import com.cfs.BMS.service.PortalSessionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class PortalAuthController {
    private final PortalAuthService portalAuthService;
    private final PortalSessionService portalSessionService;

    @PostMapping("/portal-login")
    public ResponseEntity<PortalLoginResponse> portalLogin(@RequestBody LoginRequest request) {
        return ResponseEntity.ok(portalAuthService.login(request));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@RequestAttribute(name = "com.cfs.BMS.security.PortalPrincipal", required = false)
                                       PortalPrincipal principal) {
        portalSessionService.revoke(principal);
        return ResponseEntity.noContent().build();
    }
}
