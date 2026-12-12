# Tixify — Use Case Diagram (AI-Readable Guide)

> **Source Image:** [Use Case.png](Use%20Case.png)  
> **Purpose:** This document explains all actors, use cases, and role permissions in Tixify in structured Markdown so AI assistants and developers can understand the system scope without needing to parse the image.

---

## 1. Actors (User Roles)

Tixify has **three confirmed user roles**, stored in `USERS.role`:

| Actor | `USERS.role` Value | Description |
|---|---|---|
| **Customer** | `CUSTOMER` | End user who discovers movies, selects seats, books tickets, views booking history, and plans movie outings with friends. |
| **Admin** | `ADMIN` | Platform administrator who manages users, movies, and theatres across the entire system. |
| **Theatre Owner** | `OWNER` | Cinema partner who manages their own theatre details, screens, seats, shows, and views bookings for their theatre. |

---

## 2. Use Cases Shown in `Use Case.png`

### Customer Use Cases
1. **Register / Log In** — Create a customer account or log in to an existing account.
2. **Browse Movies** — View available movies, search, and filter by genre or language.
3. **View Theatres and Shows** — Select city, theatre, date, and showtime for a movie.
4. **Select Seats** — View the interactive seat layout (Available, Selected, Temporarily Locked, Booked) and pick seats.
5. **Book Tickets** — Confirm seat selection, create a booking record, and view the booking confirmation.
6. **View My Bookings** — View personal booking history and ticket details.

### Admin Use Cases
1. **Admin Login** — Authenticate separately with `ADMIN` role.
2. **Manage Users** — View and manage registered user accounts.
3. **Manage Theatres** — Add, edit, and delete theatres (and assign/link theatre owners).
4. **Manage Movies** — Add, edit, and delete movies in the catalog.

### Theatre Owner Use Cases
1. **Owner Login** — Authenticate with `OWNER` role.
2. **Manage Own Theatre** — Update details of the theatre owned by the logged-in owner (`THEATERS.owner_id`).
3. **Manage Screens and Seats** — Add or update screens and seat layouts inside their own theatre.
4. **Manage Shows** — Schedule, add, and edit movie shows on their screens.
5. **View Theatre Bookings** — View bookings made for shows running in their theatre.

---

## 3. Additional Core Scope Features (Kept in Project)

In addition to the use cases drawn in `Use Case.png`, Tixify keeps these differentiating Customer features in the active project scope:

### Friends Discussion & Group Booking
- **Create / Join Movie Discussion** — Start a private movie discussion and invite friends.
- **Discuss & Vote** — Share opinions and vote on a movie to reach group consensus.
- **Group Booking** — Select participating friends (or **Select All**) and proceed directly to show and seat selection for the group.

### CrowdSense & Alternative Show Finder
- **CrowdSense** — Display approximate show occupancy as **Low** (`0–30%`), **Medium** (`31–70%`), or **High** (`71–100%`) based on confirmed booked seats vs. total bookable seats.
- **Alternative Show Finder** — Suggest available shows at nearby theatres or nearby times when a user's preferred show is full or unavailable.

---

## 4. Visual Summary (Mermaid)

```mermaid
flowchart LR
    Customer([Customer])
    Admin([Admin])
    Owner([Theatre Owner])

    Customer --> UC1[Register / Log In]
    Customer --> UC2[Browse Movies]
    Customer --> UC3[View Theatres and Shows]
    Customer --> UC4[Select Seats]
    Customer --> UC5[Book Tickets]
    Customer --> UC6[View My Bookings]
    Customer --> UC7[Friends Discussion and Group Booking]
    Customer --> UC8[CrowdSense and Alternative Shows]

    Admin --> UA1[Admin Login]
    Admin --> UA2[Manage Users]
    Admin --> UA3[Manage Theatres]
    Admin --> UA4[Manage Movies]

    Owner --> UO1[Owner Login]
    Owner --> UO2[Manage Own Theatre]
    Owner --> UO3[Manage Screens and Seats]
    Owner --> UO4[Manage Shows]
    Owner --> UO5[View Theatre Bookings]
```
