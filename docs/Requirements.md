# Tixify — Requirements

These are target requirements based on the submitted college scope; they are not claims that all features are already implemented.

## Functional requirements
- FR-01: Support registration, login, logout and password management.
- FR-02: Allow users to search movie information.
- FR-03: Display movie synopsis, cast, language and ratings when available.
- FR-04: Support city/genre filters.
- FR-05: Provide theatre, screen, date and showtime selection.
- FR-06: Display available, booked and selected seat states.
- FR-07: Accept booking requests for valid show/seat selections.
- FR-08: Display a booking confirmation/summary.
- FR-09: Display seat cost and taxes according to defined rules.
- FR-10: Provide booking history according to implemented access rules.
- FR-11: Persist records in MySQL.
- FR-12: Validate API requests and return documented responses/errors.
- FR-13: Admin can log in separately from customers.
- FR-14: Admin can view and manage all users.
- FR-15: Admin can add, edit and delete movies.
- FR-16: Admin can add, edit and delete theatres.
- FR-17: Theatre Owner can log in.
- FR-18: Owner can update their own theatre info.
- FR-19: Owner can manage screens and seats.
- FR-20: Owner can add and edit shows.
- FR-21: Owner can view bookings made for their theatre.
- FR-22: Customer can view their own booking history.
- FR-23: Customers can create movie discussions, invite friends, vote on movies, and proceed to group booking.
- FR-24: System can display CrowdSense occupancy levels (Low, Medium, High) and suggest alternative shows when a show is unavailable.

## Non-functional requirements
- Usability: seat states and navigation should be understandable.
- Maintainability: separate API, business logic and persistence responsibilities.
- Data integrity: booking and seat records should remain consistent.
- Security: protect credentials and ensure authentication claims match actual code.
- Reliability: handle invalid inputs consistently.
- Testability: make core endpoints/workflows repeatable.
- Portability: document compatible setup requirements.
- Performance: measure response times before claiming performance targets.

## Constraints and assumptions
The submitted scope lists React, Spring Boot and MySQL. Screenshots show a Spring Boot backend and a `UI` folder; verify the actual frontend framework and run commands. Verify seat locking, payment, email, admin controls and deployment before describing them as implemented.
