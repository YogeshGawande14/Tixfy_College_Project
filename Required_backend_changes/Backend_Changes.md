# 🛠️ Tixify — Backend Status Summary

> Updated after Phases 2, 3, and 4 implementation on branch `dev1`.

## ✅ Completed Backend Structure (`backend/tixify-backend/`)

### 1. Configuration (`config/`)
- `CorsConfig.java` — Allows `/api/**` calls from the React frontend (`port 5173`).
- `DataSeeder.java` — Automatically loads demo cities, theatres, screens, seats, movies, shows, and accounts (`customer@tixify.com`, `admin@tixify.com`, `owner@tixify.com`) on an empty database.
- `GlobalExceptionHandler.java` — Returns clean JSON error objects instead of raw stack traces.
- `application.properties` — `server.port=8081`, MySQL datasource via `DB_URL` / `DB_USERNAME` / `DB_PASSWORD`, `server.error.include-message=always`, configurable `SHOW_SQL`.

### 2. Entities (13 total — `entity/`)
- **9 Core Tables:** `City`, `User` (`role`: `CUSTOMER`/`ADMIN`/`OWNER`), `Movie`, `Theater` (`owner_id`), `Screen`, `Seat`, `Show`, `Booking`, `BookingSeat`.
- **4 Phase 3 Tables:** `SeatLock`, `MovieDiscussion`, `DiscussionMessage`, `MovieVote`.

### 3. Repositories (13 total — `repository/`)
- One Spring Data JPA repository interface for every entity above.

### 4. Services (13 total — `service/`)
- Core: `CityService`, `TheaterService`, `ScreenService`, `SeatService`, `MovieService`, `ShowService`, `UserService` (SHA-256 hashing), `BookingService` (`@Transactional` + lock check).
- Roles: `AdminService`, `OwnerService`.
- Phase 3: `SeatLockService` (5-min hold + expiry), `ShowInsightService` (CrowdSense + alternatives), `DiscussionService` (messages + voting + consensus).

### 5. REST Controllers (13 total — `controller/`)
- `HealthController` (`GET /api/health`)
- Core: `CityController`, `TheaterController`, `ScreenController`, `SeatController`, `MovieController`, `ShowController`, `UserController`, `BookingController`.
- Roles: `AdminController`, `OwnerController`.
- Phase 3: `SeatLockController`, `ShowInsightController`, `DiscussionController`.

## 📌 Future Production Hardening Notes
- Upgrade password hashing + `localStorage` user IDs to Spring Security (`BCrypt` + JWT / HttpOnly session cookies).
- Add automated integration tests for booking concurrency and seat-lock expiration.
