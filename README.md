# Tixify

Tixify is a college project for finding movies and booking cinema tickets online. Customers can browse films, choose a city and show, select seats, and keep their booking details together. The project also includes group watch planning and movie discussions.

## Main features

- Customer registration, login, and password reset
- Movie search by title, genre, and language
- City, theatre, screen, and show listings
- Seat selection and booking history
- Booking receipt and email confirmation option
- Razorpay test checkout and a separate demo payment flow
- Watch groups with invitations, messages, polls, and votes
- Admin pages for managing movie and cinema information

## How a booking works

1. The customer signs in and chooses a movie.
2. They choose a city, theatre, show, and available seats.
3. They complete the selected payment flow.
4. Tixify saves the booking and displays its ticket details.

## Technology

- Frontend: React 19, React Router v7, and Vite 6
- Backend: Java 21 and Spring Boot 4
- Database: MySQL
- Build tools: npm (frontend) and Maven (backend)

## Run on a local computer

1. Start MySQL.
2. Open the `backend/` folder in IntelliJ IDEA (or run `./mvnw spring-boot:run`) to start `com.cfs.BMS.BmsApplication` on port `8081`.
3. From the `frontend/` directory, install dependencies and start Vite:

```bash
npm install
npm run dev
```

4. Open [http://localhost:5500](http://localhost:5500).

For production builds, run `npm run build` in `frontend/` and set `VITE_API_BASE_URL` to your deployed backend `/api` URL (see `frontend/.env.example`). Backend deployment supports `PORT` and includes `backend/Dockerfile`.

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for step-by-step free deployment instructions using **TiDB Cloud Starter**, **Render**, and **Vercel**.

The default database settings are in `backend/src/main/resources/application.properties`. They use the MySQL database `BMS` and the local `root` account. Set `MYSQL_URL` and `MYSQL_USER` if your local MySQL setup uses different values. Keep passwords and email credentials out of Git; set them as environment variables in IntelliJ.

Sample cities, cinemas, screens, seats, and shows are added for local demonstration. Set `DEMO_DATA_ENABLED=false` in the backend run configuration to turn off the demo data seeder.

## API examples

The API base URL is `http://localhost:8081/api`.

- `GET /movies` — list movies
- `GET /movies/search?title=...` — search movies
- `GET /cities` — list cities
- `GET /theaters/city/{cityId}` — list theatres in a city
- `GET /shows/city/{cityId}` — list shows in a city
- `GET /shows/{showId}/occupancy` — show seat occupancy
- `POST /bookings` — create a booking
- `POST /demo-payment/create` and `/demo-payment/complete` — use the demo payment flow
- `POST /payment/create-order` and `/payment/verify` — use Razorpay test mode

This is a student project for local development and demonstration. Use test payment credentials for the Razorpay test flow.
