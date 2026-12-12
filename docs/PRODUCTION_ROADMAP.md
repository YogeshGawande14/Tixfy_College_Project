# Tixify — Production Readiness Roadmap (100% Free Tier)

> Goal: Take **Tixify** from a working local MCA project to a clean, secure, market-ready web app deployed on **free-tier services** (\$0/month to start).

---

## Clean Target Folder Structure

```text
Tixify/
├── README.md                    # Main project overview
├── start-tixify.bat             # One-click local dev launcher (Windows)
├── backend/                     # Spring Boot REST API (Java 21) — pending flatten from backend/tixify-backend/
├── frontend/                    # React + Vite web app
│   ├── README.md
│   └── src/
└── docs/                        # All documentation, diagrams & plans
    ├── README.md
    ├── PROJECT_CONTEXT.md
    ├── PRODUCTION_ROADMAP.md    # This file
    ├── Architecture_and_Workflow.md
    ├── Activity2_Project_Scope.md
    ├── Database_Design.md
    ├── Module_Specifications.md
    ├── Requirements.md
    ├── VIVA_QA.md
    ├── diagrams/                # PNGs, Mermaid ERD, AI guides & prompt
    └── planning/                # TASKS.md & BACKEND_STATUS.md
```

---

## Free-Tier Production Tech Stack (\$0 / month)

| Layer | Free Resource | Why |
|---|---|---|
| **Frontend Hosting** | **Vercel** or **Cloudflare Pages** (Free) | Auto-deploys from GitHub, free HTTPS, global CDN, SPA routing |
| **Backend Hosting** | **Render** (Free Web Service) or **Railway** (Free trial) / **Oracle Cloud Always Free** | Runs Dockerized Spring Boot container over HTTPS |
| **Database (MySQL)** | **Aiven for MySQL** (Free tier) or **TiDB Serverless** (MySQL-compatible free tier) | Managed cloud MySQL with backups & SSL |
| **Email / Receipts** | **Brevo** or **Resend** (Free tier) | Sends booking confirmation emails |
| **Payments** | **Razorpay Test Mode** (free to integrate; pay-per-transaction only when live) | Realistic checkout without upfront cost |
| **CI/CD & Testing** | **GitHub Actions** (Free for public repos / 2,000 mins/month private) | Automatically runs Maven + Vite build on every PR |
| **Error & Uptime Monitoring** | **Sentry** (Free dev tier) + **UptimeRobot** (Free tier) | Alerts if backend goes down or crashes (also keeps free servers warm) |

---

## Production Readiness Phases

### Phase P1 — Repository Hygiene & Clean Structure *(In Progress)*
- [x] Move all documentation into `docs/`, diagrams into `docs/diagrams/`, planning files into `docs/planning/`.
- [x] Rename `frontend/FRONTEND_SETUP.md` → `frontend/README.md`.
- [ ] Flatten `backend/tixify-backend/` → `backend/` (requires stopping the currently running backend on port `8081` first) and update `start-tixify.bat`.
- [ ] Add root `.gitignore` check so `node_modules/`, `target/`, `dist/`, `.env.local` are never committed.

### Phase P2 — Real Security & Auth (Must-Have Before Launch)
- [ ] Add **Spring Security** with **`BCryptPasswordEncoder`** (replace plain `SHA-256`).
- [ ] Replace `localStorage` user IDs with signed **JWT access tokens** (or HttpOnly session cookies).
- [ ] Protect endpoints by role:
  - `/api/admin/**` → `ADMIN` only
  - `/api/owner/**` → `OWNER` only (and verify owner owns the theatre/screen/show)
  - `/api/bookings/**`, `/api/seat-locks/**`, `/api/discussions/**` → authenticated users
- [ ] Restrict `CorsConfig` to read allowed origins from an env variable (`CORS_ALLOWED_ORIGINS`) instead of `*`.
- [ ] Add request validation (`spring-boot-starter-validation` + `@Valid`) on all request bodies.
- [ ] Remove auto-seeding of weak demo passwords in `prod` profile (`@Profile("!prod")` on `DataSeeder`).

### Phase P3 — Database Reliability & High-Traffic Safety
- [ ] Add **Flyway** SQL migrations (`src/main/resources/db/migration/V1__init.sql`) and change `ddl-auto` to `validate` in production.
- [ ] Add database-level unique constraints / pessimistic locks so simultaneous requests cannot book the same seat at the exact same millisecond.
- [ ] Add a scheduled background job (`@Scheduled`) to automatically mark expired `seat_locks` as `EXPIRED`.
- [ ] Add `application-prod.properties` reading all secrets from environment variables.

### Phase P4 — Automated Testing & CI/CD (Free with GitHub Actions)
- [ ] Add JUnit + Mockito unit tests for `BookingService`, `SeatLockService`, `ShowInsightService`, and `UserService`.
- [ ] Add GitHub Actions workflow (`.github/workflows/ci.yml`) running:
  - `cd backend && ./mvnw test`
  - `cd frontend && npm ci && npm run build`

### Phase P5 — Deployment on Free Tiers
- [ ] Add `Dockerfile` inside `backend/` (multi-stage Eclipse Temurin 21 build).
- [ ] Provision free cloud MySQL (**Aiven** or **TiDB Serverless**).
- [ ] Deploy **Backend** to **Render** / **Oracle Cloud Always Free** with env vars (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`, `SPRING_PROFILES_ACTIVE=prod`).
- [ ] Deploy **Frontend** to **Vercel** or **Cloudflare Pages** with `VITE_API_BASE_URL` pointing to the deployed backend URL + SPA rewrite rule (`vercel.json` or `_redirects`).
- [ ] Configure **UptimeRobot** (ping `/api/health`) and **Sentry** error tracking.

### Phase P6 — Market Features & Launch Polish
- [ ] Integrate **Razorpay Test Mode** checkout + server-side signature verification.
- [ ] Send booking confirmation emails (**Brevo / Resend**) with a unique booking reference & QR code image.
- [ ] Add booking cancellation + refund status flow.
- [ ] Add Privacy Policy, Terms of Service, mobile responsive polish, and Lighthouse performance pass.
