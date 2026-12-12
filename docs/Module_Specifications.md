# Tixify — Module Specifications

The modules below are taken from the submitted college scope. These describe intended behavior; implementation status must be confirmed through code review and testing.

## M1. User Authentication
**Scope:** Registration, login, logout and password management.  
**Acceptance checks:** valid/invalid requests handled appropriately; passwords not stored as plain text; protected operations reject unauthorized requests where applicable. Verify the actual authentication/session/token approach.

## M2. Movie Discovery & Search
**Scope:** Search movies, view synopsis/cast/language/ratings, filter by city or genre.  
**Acceptance checks:** search and filters return matching data; empty results are handled clearly; UI data corresponds to backend responses where integrated.

## M3. Theater & Show Management
**Scope:** Choose theatre, screen, date and showtime.  
**Acceptance checks:** show records refer to the intended movie/screen; invalid IDs and unavailable showtimes are handled; date/time display matches stored values.

## M4. Interactive Seat Selection
**Scope:** Visual seat grid showing available, booked and selected seats.  
**Acceptance checks:** displayed states match backend data; invalid seats are rejected; duplicate booking attempts are handled according to defined rules. A visual grid alone does not prove real-time locking or concurrency safety.

## M5. Booking & Ticket Confirmation
**Scope:** Ticket reservation, booking summary including seat cost/taxes, and booking history (View My Bookings).  
**Acceptance checks:** valid booking creates the expected record; invalid references are rejected; price/tax calculations are tested; booking history (View My Bookings) respects user access rules if implemented.

## M6. Admin Module
**Scope:** Admin login, manage all users, manage all movies, and manage all theatres.  
**Acceptance checks:** only users with `ADMIN` role can access admin operations; user, movie, and theatre CRUD operations persist properly and reject unauthorized requests.

## M7. Theatre Owner Module
**Scope:** Owner login, manage own theatre info, manage screens and seats, manage shows, and view bookings for their theatre.  
**Acceptance checks:** only users with `OWNER` role can access owner operations; owners can only modify their own theatre, screens, seats, and shows, and view bookings belonging to their theatre.

## M8. Friends Discussion & Group Booking
**Scope:** Private movie discussions, friend invitations, voting/consensus, participant selection, and group ticket booking.  
**Acceptance checks:** invited participants can join discussions and vote; group booking flow transitions cleanly to show and seat selection.

## M9. Alternative Show Finder & CrowdSense
**Scope:** Alternative show recommendations when a preferred show is full/unavailable, and CrowdSense occupancy indicators (Low, Medium, High) based on confirmed booked seats.  
**Acceptance checks:** alternative shows reflect real seat availability; CrowdSense excludes cancelled bookings and expired seat locks.

## Cross-module checks
- Enforce role-based access control across all modules using the three roles: `CUSTOMER`, `ADMIN`, and `OWNER`.
- Validate database relationships and transaction behavior.
- Document actual API paths and request/response shapes.
- Avoid publishing secrets.
- Mark a feature complete only after it has been verified.
