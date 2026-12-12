# Tixify

**Tixify** is a proposed movie discovery and cinema ticket booking platform. The updated scope supports **Customer**, **Admin**, and **Theatre Owner** roles, along with **Friends Discussion & Group Booking** and **CrowdSense** occupancy indicators.

## User and system workflows

These simple swimlane diagrams show the order of actions. The **USER** lane shows what the customer does; the **TIXIFY SYSTEM** lane shows what the application does. They use GitHub-supported Mermaid syntax.

### Movie booking workflow

```mermaid
flowchart LR
    subgraph USER[USER]
        direction TB
        UStart([START])
        UOpen[Open Tixify website]
        ULogin[Register or log in]
        UBrowse[Browse movies]
        UChooseMovie[Choose a movie]
        UChooseShow[Choose theater and showtime]
        UChooseSeats[Select seats]
        UConfirm[Confirm booking]
        UViewTicket[View or print ticket]
        UEnd([END])
    end

    subgraph SYSTEM[TIXIFY SYSTEM]
        direction TB
        SVerify[Check account details]
        DLogin{"Login details correct?"}
        SLoginError[Show login error]
        SHome[Display home page]
        SMovies[Display movies]
        SShows[Display showtimes]
        SSeats[Display available seats]
        SCheckSeats[Check seat availability]
        DSeats{"Are seats available?"}
        SUnavailable[Show seats unavailable]
        SLock[Hold seats for a short time - proposed]
        SSave[Save booking in MySQL]
        SReceipt[Display booking confirmation and ticket]
    end

    UStart --> UOpen --> ULogin --> SVerify --> DLogin
    DLogin -- No --> SLoginError --> ULogin
    DLogin -- Yes --> SHome --> UBrowse --> SMovies
    SMovies --> UChooseMovie --> UChooseShow --> SShows
    SShows --> SSeats --> UChooseSeats --> SCheckSeats --> DSeats
    DSeats -- No --> SUnavailable --> UChooseSeats
    DSeats -- Yes --> SLock --> UConfirm --> SSave --> SReceipt
    SReceipt --> UViewTicket --> UEnd
```

### Friends movie discussion workflow

```mermaid
flowchart LR
    subgraph USER[USER]
        direction TB
        DStart([START])
        DOpen[Open a movie page]
        DCreate[Create discussion and invite friends]
        DRespond[Friend responds to invitation]
        DMessage[Send message, reply, or like]
        DEnd([END])
    end

    subgraph SYSTEM[TIXIFY SYSTEM]
        direction TB
        DShow[Show movie discussions]
        DSave[Save private discussion]
        DInvite[Send invitations]
        DInviteCheck{"Invitation accepted?"}
        DDeclined[Mark invitation rejected]
        DMember[Add friend as participant]
        DAccess[Check participant access]
        DStore[Save and display messages]
    end

    DStart --> DOpen --> DShow --> DCreate --> DSave --> DInvite
    DInvite --> DRespond --> DInviteCheck
    DInviteCheck -- No --> DDeclined --> DEnd
    DInviteCheck -- Yes --> DMember --> DMessage --> DAccess --> DStore --> DEnd
```

**Note:** Temporary seat holds, friends discussions, and CrowdSense are part of the proposed updated scope. Confirm implementation status before describing them as completed features.

### Admin workflow

```mermaid
flowchart LR
    subgraph ADMIN[ADMIN]
        direction TB
        AStart([START])
        ALogin[Log in as Admin]
        ADash[Open Admin Dashboard]
        AManage[Manage Users, Movies, or Theatres]
        AEnd([END])
    end

    subgraph SYSTEM[TIXIFY SYSTEM]
        direction TB
        AVerify[Verify Admin credentials and role]
        ASave[Update users, movies, or theatres in MySQL]
        AConfirm[Display updated records]
    end

    AStart --> ALogin --> AVerify --> ADash --> AManage --> ASave --> AConfirm --> AEnd
```

### Theatre Owner workflow

```mermaid
flowchart LR
    subgraph OWNER[THEATRE OWNER]
        direction TB
        OStart([START])
        OLogin[Log in as Theatre Owner]
        ODash[Open Owner Dashboard]
        OManage[Manage Theatre, Screens, or Shows]
        OBookings[View Theatre Bookings]
        OEnd([END])
    end

    subgraph SYSTEM[TIXIFY SYSTEM]
        direction TB
        OVerify[Verify Owner credentials and role]
        OSave[Save theatre, screen, or show changes in MySQL]
        OLoadBookings[Fetch bookings for owner's theatre]
    end

    OStart --> OLogin --> OVerify --> ODash --> OManage --> OSave --> OBookings --> OLoadBookings --> OEnd
```

## Main modules

1. **User Authentication and Management** — customer, administrator, and theatre owner accounts (`CUSTOMER`, `ADMIN`, `OWNER`).
2. **Movie Discovery and Management** — movie browsing, search, filters, and catalog management.
3. **Theater and Show Management** — cities, theaters, screens, seats, and showtimes.
4. **Interactive Seat Selection** — view and choose seats; temporary seat holds are proposed.
5. **Booking and Ticket Confirmation** — bookings, receipts, booking history (View My Bookings), ticket PDFs, and optional email.
6. **Friends Movie Discussion & Group Booking** — private movie discussions, invitations, messages, and group booking; proposed in the updated scope.
7. **Smart Show Recommendations & CrowdSense** — alternative show finder and estimated crowd occupancy levels (Low, Medium, High).
8. **Admin Module** — admin login, manage all users, manage all movies, and manage all theatres.
9. **Theatre Owner Module** — owner login, manage own theatre info, manage screens and seats, manage shows, and view bookings for their theatre.

## Technology

- Frontend: React, JavaScript
- Backend: Java 21 and Spring Boot REST API
- Database: MySQL
- Local API default: `http://localhost:8081/api`

## Diagrams

- ![Use Case Diagram](diagrams/Use%20Case.png)
- ![ER Diagram](diagrams/ER%20Diagram.png)
- ![Table Structure](diagrams/Table%20Structure.png)

## Documentation

- [Documentation Index](README.md)
- [Production Roadmap](PRODUCTION_ROADMAP.md)
- [Requirements](Requirements.md)
- [Module Specifications](Module_Specifications.md)
- [Use Case Diagram Guide](diagrams/Use_Case_Diagram.md)
- [Database Design](Database_Design.md)
- [ER Diagram Guide](diagrams/ER_Diagram.md)
- [Table Structure & Data Dictionary](diagrams/Table_Structure.md)
- [Tixify ERD (Mermaid)](diagrams/Tixify_ERD.mmd)
- [Activity 2 Project Scope](Activity2_Project_Scope.md)

## Project status

This is an academic project prototype. The synopsis and requirements describe the updated scope. Role-based authorization (`CUSTOMER`, `ADMIN`, `OWNER`), temporary seat locks, transaction-safe reservations, CrowdSense, and Friends Movie Discussion & Group Booking need implementation and verification before being called complete. There is no payment gateway in the current scope.
