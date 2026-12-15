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
            writeError(response, HttpServletResponse.SC_UNAUTHORIZED, "Sign-in required. Please sign in and try again.");
            return false;
        }
        if (!"STAFF".equals(requiredRole) && !"AUTHENTICATED".equals(requiredRole)
                && !requiredRole.equals(principal.role())) {
            writeError(response, HttpServletResponse.SC_FORBIDDEN, "Your account does not have access to this portal.");
            return false;
        }
        if ("THEATRE_ADMIN".equals(principal.role())) {
            boolean active = theaterRepository.findById(principal.theatreId())
                    .map(theatre -> theatre.getStatus() == TheaterStatus.ACTIVE
                            && theatre.getCity() != null && theatre.getCity().isActive()).orElse(false);
            if (!active) {
                writeError(response, 423,
                        "This theatre is not active. Its management portal is unavailable.");
                return false;
            }
        }
        request.setAttribute(PRINCIPAL_ATTRIBUTE, principal);
        return true;
    }

    private String requiredRole(String path, String method) {
        if ("POST".equals(method) && ("/api/auth/portal-login".equals(path)
                || "/api/users/register".equals(path) || "/api/users/login".equals(path)
                || "/api/users/registration/send-code".equals(path)
                || "/api/users/admin/register".equals(path) || "/api/users/forgot-password".equals(path)
                || "/api/users/verify-reset-code".equals(path) || "/api/users/reset-password".equals(path)
                || "/api/theaters/register".equals(path))) return null;
        if ("GET".equals(method) && "/api/users/admin/setup-available".equals(path)) return null;
        if ("POST".equals(method) && "/api/auth/logout".equals(path)) return "STAFF";
        if (path.startsWith("/api/super-admin/")) return "SUPER_ADMIN";
        if (path.startsWith("/api/theatre-admin/")) return "THEATRE_ADMIN";
        if ("POST".equals(method) && "/api/sms/test".equals(path)) return "SUPER_ADMIN";
        if ("GET".equals(method) && "/api/users".equals(path)) return "SUPER_ADMIN";
        if ("GET".equals(method) && path.matches("/api/users/\\d+")) return "AUTHENTICATED";
        if (("POST".equals(method) && ("/api/cities".equals(path) || "/api/movies".equals(path)
                || "/api/theaters".equals(path) || "/api/screens".equals(path)
                || "/api/seats".equals(path) || "/api/shows".equals(path)))
                || ("PUT".equals(method) && path.matches("/api/(cities|movies|theaters|screens|seats|shows)/\\d+"))
                || ("DELETE".equals(method) && path.matches("/api/(cities|movies|theaters|screens|seats|shows)/\\d+"))) return "SUPER_ADMIN";
        if ("GET".equals(method) && (path.matches("/api/(cities|movies|theaters|screens|seats|shows)(/.*)?")
                || "/api".equals(path) || "/api/health".equals(path))) return null;
        if ("GET".equals(method) && path.matches("/api/bookings/show/\\d+/available-seats")) return null;
        return "USER";
    }

    private void writeError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"message\":\"" + message.replace("\\", "\\\\").replace("\"", "\\\"") + "\"}");
    }
}
