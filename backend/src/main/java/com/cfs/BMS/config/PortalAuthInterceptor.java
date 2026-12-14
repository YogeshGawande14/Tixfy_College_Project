package com.cfs.BMS.config;

import com.cfs.BMS.enums.TheaterStatus;
import com.cfs.BMS.repository.TheaterRepository;
import com.cfs.BMS.security.PortalPrincipal;
import com.cfs.BMS.service.PortalSessionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class PortalAuthInterceptor implements HandlerInterceptor {
    public static final String PRINCIPAL_ATTRIBUTE = "com.cfs.BMS.security.PortalPrincipal";
    private final PortalSessionService sessionService;
    private final TheaterRepository theaterRepository;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws IOException {
        if (HttpMethod.OPTIONS.matches(request.getMethod())) return true;
        String path = request.getRequestURI().substring(request.getContextPath().length());
        String requiredRole = requiredRole(path, request.getMethod());
        if (requiredRole == null) return true;

        String authorization = request.getHeader("Authorization");
        String token = authorization != null && authorization.regionMatches(true, 0, "Bearer ", 0, 7)
                ? authorization.substring(7).trim() : null;
        PortalPrincipal principal = sessionService.resolve(token);
        if (principal == null) {
            writeError(response, HttpServletResponse.SC_UNAUTHORIZED, "Staff sign-in required. Please sign in again.");
            return false;
        }
        if (!"STAFF".equals(requiredRole) && !requiredRole.equals(principal.role())) {
            writeError(response, HttpServletResponse.SC_FORBIDDEN, "Your account does not have access to this portal.");
            return false;
        }
        if ("THEATRE_ADMIN".equals(principal.role())) {
            TheaterStatus status = theaterRepository.findById(principal.theatreId())
                    .map(theatre -> theatre.getStatus()).orElse(null);
            if (status != TheaterStatus.ACTIVE) {
                writeError(response, 423,
                        "This theatre is not active. Its management portal is unavailable.");
                return false;
            }
        }
        request.setAttribute(PRINCIPAL_ATTRIBUTE, principal);
        return true;
    }

    private String requiredRole(String path, String method) {
        if ("POST".equals(method) && "/api/auth/logout".equals(path)) return "STAFF";
        if (path.startsWith("/api/super-admin/")) return "SUPER_ADMIN";
        if (path.startsWith("/api/theatre-admin/")) return "THEATRE_ADMIN";
        if (path.startsWith("/api/payment/") || path.startsWith("/api/demo-payment/")) return "USER";
        if (path.startsWith("/api/bookings/")
                && !path.matches("/api/bookings/show/\\d+/available-seats")) return "USER";
        if ("GET".equals(method) && "/api/users".equals(path)) return "SUPER_ADMIN";
        if (("POST".equals(method) && ("/api/cities".equals(path) || "/api/movies".equals(path)
                || "/api/theaters".equals(path) || "/api/screens".equals(path)
                || "/api/seats".equals(path) || "/api/shows".equals(path)))
                || ("PUT".equals(method) && path.startsWith("/api/movies/"))
                || ("DELETE".equals(method) && path.startsWith("/api/movies/"))) return "SUPER_ADMIN";
        return null;
    }

    private void writeError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"message\":\"" + message.replace("\\", "\\\\").replace("\"", "\\\"") + "\"}");
    }
}
