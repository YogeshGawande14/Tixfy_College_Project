# Tixify

Tixify is a college project for discovering movies and booking cinema tickets. Customers can browse movies, choose a city and showtime, select seats, and manage their tickets. The project also includes watch groups and staff tools for managing cinema listings.

## Features

- Customer accounts with email or phone verification, sign-in, and password reset
- Movie browsing and search by title, genre, and language
- City, theatre, screen, showtime, and seat listings
- Seat selection, booking history, ticket receipts, and booking email confirmations
- Razorpay test checkout and a separate demo payment flow
- Watch groups with invitations, messages, polls, and votes
- Administration tools for movies, cities, theatres, screens, and shows

## Booking flow

1. Sign in and select a movie.
2. Choose a city, theatre, showtime, and available seats.
3. Complete the payment flow offered for that booking.
4. View the booking confirmation and ticket details.

Razorpay runs in test mode when configured for testing. The demo payment and Tixify Pay flows are for project demonstrations and do not collect real payments.

## Technology

- **Frontend:** React 19, React Router 7, and Vite 6
- **Backend:** Java 21 and Spring Boot 4
- **Database:** MySQL
- **Build tools:** npm and Maven

## Project structure

```text
backend/
  src/main/java/com/cfs/BMS/
    config/       Application configuration
    controller/   REST API endpoints
    dto/          API request and response types
    entity/       JPA database entities
    repository/   Database access
    service/      Application and business logic
  src/main/resources/
    application.properties
  Dockerfile
  mvnw, mvnw.cmd
frontend/
  src/
    api/          Backend API clients
    components/   Shared React components
    context/      App-wide state and authentication
    hooks/        Shared React hooks
    pages/        Route pages
    styles/       CSS
    utils/        Frontend helpers
  .env.example
  package.json
DEPLOYMENT.md
```

## Run locally

### Requirements

- Java 21
- Node.js and npm
- A running MySQL server

### 1. Configure the backend

The default database URL creates and uses the `BMS` database on local MySQL. By default, the project uses the local `root` account. If your MySQL setup requires a password or different connection details, set these values in the IntelliJ backend run configuration or your local shell:

| Variable | Purpose | Default |
| --- | --- | --- |
| `DB_URL` | JDBC connection URL; include the provider's TLS options | Local MySQL URL |
| `DB_USERNAME` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | Empty |
| `PORT` | Backend HTTP port | `8081` |

Email delivery supports the Resend HTTPS API or SMTP. Resend is recommended on free hosts that block SMTP; set `RESEND_API_KEY` and a `MAIL_FROM` address on a verified Resend domain. When both providers are configured, Resend is used. For Gmail SMTP, use an app password and keep it out of Git.

| Variable | Purpose | Default |
| --- | --- | --- |
| `EMAIL_ENABLED` | Enables Tixify email | `true` |
| `MAIL_HOST` | SMTP server | `smtp.gmail.com` |
| `MAIL_PORT` | SMTP port | `587` |
| `MAIL_USERNAME` | SMTP account username | Empty |
| `MAIL_PASSWORD` | SMTP password or app password | Empty |
| `MAIL_FROM` | Sender address | Falls back to `MAIL_USERNAME` |
| `RESEND_API_KEY` | Resend send-only API key; takes precedence over SMTP when `MAIL_FROM` is set | Empty |

The current email verification flow sends a one-time code for the registration form; it does not generate a callback link. `FRONTEND_URL` supplies the default CORS origin. `BACKEND_URL` and `JWT_SECRET` are not used: customer/staff authentication uses random opaque tokens stored as hashed, expiring database sessions.

To use Razorpay’s test checkout, set `RAZORPAY_MODE=TEST`, `RAZORPAY_KEY_ID`, and `RAZORPAY_KEY_SECRET`. Use test credentials only. Phone verification requires `FAST2SMS_API_KEY`. Optional project switches include `DEMO_DATA_ENABLED=false` to disable seeded sample data, `DEMO_PAYMENT_ENABLED=true` to enable the demo payment endpoints, and `TIXIFY_PAY_ENABLED=true` to enable Tixify Pay.

Do not add local passwords, API keys, or `.env` files to Git. The root `.gitignore` excludes local env files and `application-local.properties`.

### 2. Start the backend

In IntelliJ IDEA, open the `backend/` folder and run `com.cfs.BMS.BmsApplication`. The API starts on port `8081` by default.

Alternatively, from the `backend/` directory, run the Maven wrapper:

```bash
# macOS or Linux
./mvnw spring-boot:run

# Windows
./mvnw.cmd spring-boot:run
```

### 3. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5500](http://localhost:5500). Vite proxies local `/api` requests to the backend on port `8081`.

### Production build

From `frontend/`, run:

```bash
npm run build
```

When the frontend is deployed separately, set `VITE_API_BASE_URL` to the backend API base URL, including `/api`. See [`frontend/.env.example`](frontend/.env.example). The backend Docker configuration is in [`backend/Dockerfile`](backend/Dockerfile).

For cloud setup and free-tier limitations, use [`DEPLOYMENT.md`](DEPLOYMENT.md). Render Free and Railway Free/Trial/Hobby block outbound SMTP, so use Resend's HTTPS API on those plans. Render Free also sleeps after idle periods, so it is suitable for a demo rather than a reliably always-on production service.

## API overview

The local API base URL is `http://localhost:8081/api`. The following examples are relative to that base URL:

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/movies` | List movies |
| `GET` | `/movies/search?title=...` | Search movies |
| `GET` | `/cities` | List cities |
| `GET` | `/theaters/city/{cityId}` | List theatres in a city |
| `GET` | `/shows/city/{cityId}` | List shows in a city |
| `GET` | `/shows/{showId}/occupancy` | Get show seat occupancy |
| `POST` | `/users/registration/send-code` | Request a registration verification code |
| `POST` | `/users/register` | Register with a verification code |
| `POST` | `/users/login` | Sign in as a customer |
| `POST` | `/bookings` | Create a booking |
| `POST` | `/payments/razorpay/create-order` | Create a Razorpay test order |
| `POST` | `/payments/razorpay/confirm` | Confirm a Razorpay payment |
| `POST` | `/demo-payment/create` | Start a demo payment |
| `POST` | `/demo-payment/complete` | Complete a demo payment |

## Deployment

See [`DEPLOYMENT.md`](DEPLOYMENT.md) for the project’s deployment instructions using TiDB Cloud Starter, Render, and Vercel. Configure database, email, and payment credentials as environment variables in the relevant deployment settings.

Tixify is intended for student development and demonstration. Use test credentials for payment integrations and never commit real credentials.
