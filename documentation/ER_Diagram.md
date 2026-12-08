# Tixify — Entity Relationship Diagram (AI-Readable Guide)

> **Source Files:** [ER Diagram.png](ER%20Diagram.png) | [Tixify_ERD.mmd](Tixify_ERD.mmd)  
> **Purpose:** This document explains every entity, key, relationship, and cardinality in the Tixify ER Diagram in structured Markdown so AI assistants and developers can inspect the data model directly.

---

## 1. Core Entities (9 Tables)

1. **CITIES** — Stores city and state locations where theatres operate.
2. **USERS** — Stores all user accounts across roles (`CUSTOMER`, `ADMIN`, `OWNER`).
3. **MOVIES** — Stores movie catalog details (title, description, genre, language, duration, rating, release date, poster).
4. **THEATERS** — Stores cinema/theatre venues, linked to a city (`city_id`) and an owner (`owner_id`).
5. **SCREENS** — Stores individual screens inside each theatre (`theater_id`).
6. **SEATS** — Stores individual seats inside each screen (`screen_id`), including row, column, seat number, and seat type.
7. **SHOWS** — Stores scheduled screenings linking a movie (`movie_id`) and a screen (`screen_id`) with date, start/end time, and ticket price.
8. **BOOKINGS** — Stores ticket booking headers linking a user (`user_id`) and a show (`show_id`), with total price, booking status, and timestamp.
9. **BOOKING_SEATS** — Junction table connecting a booking (`booking_id`) to one or more seats (`seat_id`).

---

## 2. Entity Relationships & Cardinality

| Parent Entity | Relationship | Child Entity | Cardinality | Foreign Key |
|---|---|---|---|---|
| `CITIES` | has | `THEATERS` | `1 : N` | `THEATERS.city_id → CITIES.city_id` |
| `USERS` | owns | `THEATERS` | `1 : N` | `THEATERS.owner_id → USERS.user_id` |
| `THEATERS` | has | `SCREENS` | `1 : N` | `SCREENS.theater_id → THEATERS.theater_id` |
| `SCREENS` | contains | `SEATS` | `1 : N` | `SEATS.screen_id → SCREENS.screen_id` |
| `MOVIES` | featured in | `SHOWS` | `1 : N` | `SHOWS.movie_id → MOVIES.movie_id` |
| `SCREENS` | schedules | `SHOWS` | `1 : N` | `SHOWS.screen_id → SCREENS.screen_id` |
| `USERS` | makes | `BOOKINGS` | `1 : N` | `BOOKINGS.user_id → USERS.user_id` |
| `SHOWS` | has | `BOOKINGS` | `1 : N` | `BOOKINGS.show_id → SHOWS.show_id` |
| `BOOKINGS` | contains | `BOOKING_SEATS` | `1 : N` | `BOOKING_SEATS.booking_id → BOOKINGS.booking_id` |
| `SEATS` | referenced in | `BOOKING_SEATS` | `1 : N` | `BOOKING_SEATS.seat_id → SEATS.seat_id` |

---

## 3. Notes Comparing `ER Diagram.png` and `Tixify_ERD.mmd`

- **Visual diagram (`ER Diagram.png`):** Drawn in Chen notation (rectangles for entities, diamonds for relationships, ovals for key attributes). It shows the 9 core tables without yet displaying `USERS.role` or `THEATERS.owner_id` visually.
- **Mermaid ERD (`Tixify_ERD.mmd`):** Updated for the new role-based scope to include `varchar role` in `USERS`, `int owner_id FK` in `THEATERS`, and the `USERS ||--o{ THEATERS : owns` relationship.
- **No `PAYMENTS` table:** `PAYMENTS` was removed from the 9-table core ER diagram.

---

## 4. Planned / Extended Entities (Kept Feature Scope)

To support **Temporary Seat Locking**, **Friends Discussion & Group Booking**, and **CrowdSense** (which reads `BOOKINGS` + `BOOKING_SEATS` + `SEATS`), the following extended tables are planned when implemented in the backend:

- **SEAT_LOCKS** — Temporary 5-minute seat holds (`show_id`, `seat_id`, `user_id`, `expires_at`, `status`).
- **DISCUSSIONS / COMMENTS** — Private movie discussions and friend messages.
- **GROUPS / GROUP_MEMBERS / MOVIE_VOTES** — Group creation, participant invitations, movie voting, and consensus tracking before group booking.

---

## 5. Embedded Mermaid ERD

For the exact machine-readable Mermaid source, see [Tixify_ERD.mmd](Tixify_ERD.mmd).
