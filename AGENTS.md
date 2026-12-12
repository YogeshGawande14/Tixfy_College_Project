# AGENTS.md — Tixify Project Instructions

Instructions for AI coding agents working in this repository.

## 1. Git & Branch Rules
- **Always work on branch `dev1`.** Never work on, commit to, or push to `dev2` or `main` unless explicitly asked.
- Keep commits small, logical, and focused on one clear change with short, plain-English commit messages.
- Never commit secrets, passwords, `.env.local`, `node_modules/`, `dist/`, or `target/`.

## 2. Project Scope & Roles
- **Tixify** is a full-stack Online Movie Discovery & Cinema Ticket Booking System (MCA project moving toward free-tier production readiness).
- **3 User Roles** (`USERS.role`): `CUSTOMER`, `ADMIN`, `OWNER` (Theatre Owner).
- **Kept Core Features:**
  - Customer booking flow: City → Theatre → Screen → Show → Seat Selection → Confirmation → My Bookings.
  - **5-Minute Temporary Seat Locking** + transaction-safe booking (`@Transactional`).
  - **CrowdSense** occupancy indicator (`LOW` 0–30%, `MEDIUM` 31–70%, `HIGH` 71–100%) + **Alternative Show Finder**.
  - **Friends Discussion & Group Booking** (discussions, chat messages, movie voting, group booking handoff).
- **Out of Scope (do not add unless asked):** `VibeMatch`, `SeatDNA`.

## 3. Repository Structure
- `frontend/` — React + JavaScript + Vite + `react-router-dom` + `lucide-react` + custom CSS (`src/styles.css`, **no Tailwind CSS**).
- `backend/` *(currently `backend/tixify-backend/` until flattened)* — Java 21 + Spring Boot 4.1.2 + Spring Data JPA + Hibernate + MySQL 8.0 (`server.port=8081`).
- `docs/` — Project documentation, `PROJECT_CONTEXT.md`, `PRODUCTION_ROADMAP.md`, `VIVA_QA.md`.
- `docs/diagrams/` — PNG diagrams, `Tixify_ERD.mmd`, AI-readable guides (`Use_Case_Diagram.md`, `ER_Diagram.md`, `Table_Structure.md`).
- `docs/planning/` — `TASKS.md` and `BACKEND_STATUS.md`.
- `start-tixify.bat` — Windows launcher that auto-detects Java 21 and starts Backend (`8081`) + Frontend (`5173`).

## 4. Build & Verify Commands (Windows PowerShell)
- **Frontend build:** `npm.cmd run build --prefix frontend`
- **Frontend dev:** `cd frontend` then `npm.cmd run dev`
- **Backend compile:**
  Set `JAVA_HOME` if not in `PATH` (`C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot`), then run `.\mvnw.cmd compile` inside the backend folder.
- **Database config:** Reads `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` from environment variables (never hardcode real passwords in `application.properties`).

## 5. Key Rules When Making Changes
- Inspect actual source files before claiming a feature is implemented or fixed.
- Teach the user in beginner-friendly language: explain *what* changed, *why*, and *how to verify*.
- Verify frontend build (`npm.cmd run build`) and/or backend compile (`mvnw.cmd compile`) after code changes.
- Keep `docs/planning/TASKS.md`, `docs/planning/BACKEND_STATUS.md`, and `docs/PRODUCTION_ROADMAP.md` synced as phases complete.
