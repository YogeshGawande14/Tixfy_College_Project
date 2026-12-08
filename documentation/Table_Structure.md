# Tixify — Table Structure & Data Dictionary (AI-Readable Guide)

> **Source Image:** [Table Structure.png](Table%20Structure.png) | **ERD Reference:** [Tixify_ERD.mmd](Tixify_ERD.mmd)  
> **Purpose:** This document provides the complete column-level table structure (Data Dictionary) for Tixify in Markdown so AI assistants and developers can read exact column names, keys, data types, and relationships.

---

## 1. Note on `Table Structure.png` vs. `Tixify_ERD.mmd`

- `Table Structure.png` shows a simplified 7-table view (`User`, `Theatre`, `Screen`, `Show`, `Movie`, `Booking`, `Booking_Seat`) where `User.role` and `Theatre.owner_id` are already included, `city` is shown as a text column on `Theatre`, and `seat_number` is shown directly on `Booking_Seat`.
- `Tixify_ERD.mmd` and `ER Diagram.png` expand this into the normalized **9-table schema** by separating `CITIES` and `SEATS` into their own tables.
- Both are documented below so any AI or developer understands the exact mapping.

---

## 2. Complete 9-Table Structure (Normalized Schema)

### 1. `CITIES`
Stores cities where theatres are located.

| Column Name | Attribute / Constraints | Data Type | Description |
|---|---|---|---|
| `city_id` | PK, NOT NULL | `INT` | Unique city identifier |
| `name` | NOT NULL | `VARCHAR(100)` | City name |
| `state` | NOT NULL | `VARCHAR(100)` | State name |

### 2. `USERS`
Stores Customer, Admin, and Theatre Owner accounts.

| Column Name | Attribute / Constraints | Data Type | Description |
|---|---|---|---|
| `user_id` | PK, NOT NULL | `INT` | Unique user identifier |
| `name` | NOT NULL | `VARCHAR(100)` | Full name of the user |
| `email` | UNIQUE, NOT NULL | `VARCHAR(150)` | Login email address |
| `password` | NOT NULL | `VARCHAR(255)` | Hashed password |
| `phone` | NULL | `VARCHAR(20)` | Contact phone number |
| `role` | NOT NULL | `VARCHAR(20)` | User role: `CUSTOMER`, `ADMIN`, or `OWNER` |
| `created_at` | NOT NULL | `DATETIME` | Account creation timestamp |

### 3. `MOVIES`
Stores movie catalog details.

| Column Name | Attribute / Constraints | Data Type | Description |
|---|---|---|---|
| `movie_id` | PK, NOT NULL | `INT` | Unique movie identifier |
| `title` | NOT NULL | `VARCHAR(150)` | Movie title |
| `description` | NULL | `TEXT` | Synopsis / plot summary |
| `genre` | NOT NULL | `VARCHAR(50)` | Movie genre(s) |
| `language` | NOT NULL | `VARCHAR(50)` | Movie language |
| `duration_minutes` | NOT NULL | `INT` | Runtime in minutes |
| `rating` | NULL | `DECIMAL(3,1)` | Movie rating |
| `release_date` | NULL | `DATE` | Release date |
| `poster_url` | NULL | `VARCHAR(255)` | Poster image URL |

### 4. `THEATERS`
Stores cinema/theatre details, linked to a city and an owner.

| Column Name | Attribute / Constraints | Data Type | Description |
|---|---|---|---|
| `theater_id` | PK, NOT NULL | `INT` | Unique theatre identifier |
| `name` | NOT NULL | `VARCHAR(150)` | Theatre name |
| `address` | NOT NULL | `VARCHAR(255)` | Street address |
| `city_id` | FK, NOT NULL | `INT` | References `CITIES(city_id)` |
| `owner_id` | FK, NOT NULL | `INT` | References `USERS(user_id)` (where `role = 'OWNER'`) |

### 5. `SCREENS`
Stores screens inside each theatre.

| Column Name | Attribute / Constraints | Data Type | Description |
|---|---|---|---|
| `screen_id` | PK, NOT NULL | `INT` | Unique screen identifier |
| `name` | NOT NULL | `VARCHAR(50)` | Screen name or number (e.g., Screen 1) |
| `total_seats` | NOT NULL | `INT` | Total bookable seats on the screen |
| `theater_id` | FK, NOT NULL | `INT` | References `THEATERS(theater_id)` |

### 6. `SEATS`
Stores individual seats belonging to a screen.

| Column Name | Attribute / Constraints | Data Type | Description |
|---|---|---|---|
| `seat_id` | PK, NOT NULL | `INT` | Unique seat identifier |
| `seat_number` | NOT NULL | `VARCHAR(10)` | Display label (e.g., A1, B5) |
| `seat_row` | NOT NULL | `VARCHAR(5)` | Row label (e.g., A, B) |
| `seat_col` | NOT NULL | `INT` | Column number within the row |
| `seat_type` | NOT NULL | `VARCHAR(20)` | Seat category (e.g., Regular, Premium) |
| `screen_id` | FK, NOT NULL | `INT` | References `SCREENS(screen_id)` |

### 7. `SHOWS`
Stores scheduled movie screenings on a screen.

| Column Name | Attribute / Constraints | Data Type | Description |
|---|---|---|---|
| `show_id` | PK, NOT NULL | `INT` | Unique show identifier |
| `movie_id` | FK, NOT NULL | `INT` | References `MOVIES(movie_id)` |
| `screen_id` | FK, NOT NULL | `INT` | References `SCREENS(screen_id)` |
| `show_date` | NOT NULL | `DATE` | Date of the show |
| `start_time` | NOT NULL | `TIME` | Show start time |
| `end_time` | NOT NULL | `TIME` | Show end time |
| `ticket_price` | NOT NULL | `DECIMAL(10,2)` | Base ticket price for the show |

### 8. `BOOKINGS`
Stores booking headers made by customers.

| Column Name | Attribute / Constraints | Data Type | Description |
|---|---|---|---|
| `booking_id` | PK, NOT NULL | `INT` | Unique booking identifier |
| `user_id` | FK, NOT NULL | `INT` | References `USERS(user_id)` |
| `show_id` | FK, NOT NULL | `INT` | References `SHOWS(show_id)` |
| `total_price` | NOT NULL | `DECIMAL(10,2)` | Total booking amount |
| `status` | NOT NULL | `VARCHAR(30)` | Booking status (e.g., CONFIRMED, CANCELLED) |
| `booked_at` | NOT NULL | `DATETIME` | Booking creation timestamp |

### 9. `BOOKING_SEATS`
Junction table linking bookings to selected seats.

| Column Name | Attribute / Constraints | Data Type | Description |
|---|---|---|---|
| `booking_id` | PK, FK, NOT NULL | `INT` | References `BOOKINGS(booking_id)` |
| `seat_id` | PK, FK, NOT NULL | `INT` | References `SEATS(seat_id)` |

---

## 3. Foreign Key Relationship Summary

- `CITIES.city_id` `1 ── N` `THEATERS.city_id`
- `USERS.user_id` `1 ── N` `THEATERS.owner_id`
- `THEATERS.theater_id` `1 ── N` `SCREENS.theater_id`
- `SCREENS.screen_id` `1 ── N` `SEATS.screen_id`
- `MOVIES.movie_id` `1 ── N` `SHOWS.movie_id`
- `SCREENS.screen_id` `1 ── N` `SHOWS.screen_id`
- `USERS.user_id` `1 ── N` `BOOKINGS.user_id`
- `SHOWS.show_id` `1 ── N` `BOOKINGS.show_id`
- `BOOKINGS.booking_id` `1 ── N` `BOOKING_SEATS.booking_id`
- `SEATS.seat_id` `1 ── N` `BOOKING_SEATS.seat_id`
