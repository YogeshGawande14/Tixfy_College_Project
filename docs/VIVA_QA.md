# Tixify — MCA Viva Q&A Guide

Simple, clear, technically accurate answers for faculty and external examiners.

---

### 1. What is Tixify?
Tixify is a full-stack online movie discovery and cinema ticket booking system built with **React**, **Java 21 + Spring Boot**, and **MySQL**. It supports three roles (**Customer**, **Admin**, **Theatre Owner**) and includes **5-minute temporary seat locking**, **CrowdSense occupancy levels**, **Alternative Show Finder**, and **Friends Discussion & Group Booking**.

### 2. Why did you choose this technology stack?
- **React + Vite:** Fast, component-based UI with clean client-side routing (`react-router-dom`).
- **Java 21 + Spring Boot 4.1.2:** Reliable, layered REST API framework with built-in database transaction support (`@Transactional`).
- **MySQL 8.0 + Spring Data JPA / Hibernate:** Relational integrity using primary keys and foreign keys without writing repetitive boilerplate SQL.

### 3. Explain the backend architecture.
The backend follows a **layered architecture**:
1. **Controller:** Receives HTTP requests from React and returns JSON.
2. **Service:** Implements business logic (password verification, price calculation, seat locking, CrowdSense formula).
3. **Repository:** Talks to MySQL via Spring Data JPA.
4. **Entity:** Maps Java classes directly to MySQL tables.

### 4. How many database tables does Tixify have?
- **9 Core Tables:** `cities`, `users`, `movies`, `theaters`, `screens`, `seats`, `shows`, `bookings`, `booking_seats`.
- **4 Feature Tables (Phase 3):** `seat_locks`, `discussions`, `discussion_messages`, `movie_votes`.

### 5. Why do we use the `booking_seats` junction table?
One booking can contain multiple seats (e.g., A1, A2, A3), and one seat can be booked in different shows over time. A junction table cleanly represents this relationship without duplicating booking or seat rows.

### 6. How does 5-minute temporary seat locking work?
When a customer clicks **Hold & Continue**, the backend saves a row in `seat_locks` with `status = 'ACTIVE'` and `expires_at = now + 5 minutes`. Other users cannot view or book those seats while the lock is active. If the timer expires, `expireOldLocks()` marks them `EXPIRED` and frees them automatically. When the booking is confirmed, the user's locks are marked `RELEASED`.

### 7. How do you prevent double booking?
We combine two checks inside a `@Transactional` method in `BookingService`:
1. Check `booking_seats` to verify none of the selected seats are already booked (excluding `CANCELLED` bookings).
2. Check `seat_locks` to verify none of the selected seats are actively held by another user.
If any check fails, the whole transaction rolls back and returns HTTP `409 Conflict`.

### 8. What is CrowdSense and how is it calculated?
CrowdSense shows approximate booking occupancy for a show:
- Formula: `(Confirmed Booked Seats / Total Bookable Seats) * 100`
- `0–30%` → **LOW**
- `31–70%` → **MEDIUM**
- `71–100%` → **HIGH**
Cancelled bookings are excluded.

### 9. How does Alternative Show Finder work?
When a user clicks **Find alternatives** on a show, `ShowInsightService` queries other shows for the same movie that still have `availableSeats > 0`, returning theatre, city, date, time, ticket price, and CrowdSense level.

### 10. How does Friends Discussion & Group Booking work?
Users can create a movie discussion group, invite friends, exchange messages, and vote on a movie. The backend tallies votes, identifies the leading movie, and provides a **Proceed to Group Booking** button that takes the group directly to that movie's booking page.

### 11. How are the 3 user roles separated?
The `users` table has a `role` column (`CUSTOMER`, `ADMIN`, or `OWNER`). `AdminService.adminLogin()` requires `ADMIN`, and `OwnerService.ownerLogin()` requires `OWNER`. `theaters.owner_id` links each theatre to its owner user.

### 12. How does error handling work in the backend?
`GlobalExceptionHandler` (`@RestControllerAdvice`) catches exceptions and returns clean JSON (`{ "status": ..., "message": ... }`) instead of exposing raw Java stack traces.

### 13. What is CORS and why did you configure it?
Browsers block requests between different ports (`http://localhost:5173` → `http://localhost:8081`) by default. `CorsConfig.java` explicitly permits `/api/**` calls from the frontend.

### 14. How do you keep database passwords safe?
`application.properties` reads `${DB_PASSWORD:}` from the machine's environment variable instead of hardcoding the password, so no real credentials are ever committed to GitHub.

### 15. What are the honest limitations & future enhancements?
- **Current prototype limitation:** Passwords use SHA-256 and client login state uses `localStorage`; a production deployment should upgrade to **Spring Security with BCrypt + JWT / HttpOnly session cookies**.
- **Future scope:** Payment gateway integration, QR code ticket scanning, email notifications, and automated concurrency tests.
