# Tixify deployment guide

This guide uses TiDB Cloud Starter (MySQL-compatible), Render for the Spring Boot API, and Vercel for the React app. It is a low-cost demo setup, not a production-availability guarantee. Render Free services sleep when idle, and Render Free plus Railway Free/Trial/Hobby block outbound SMTP. Tixify supports Resend's HTTPS API for verification, password reset, and booking emails on those plans. Configure a Resend send-only API key and a sender address on a verified domain.

## 1. Create the MySQL database

1. Create a MySQL-compatible database with your chosen provider. TiDB Cloud Starter is one option with a current free quota.
2. Create a database/schema named `BMS` if your provider does not create one for you.
3. Copy the provider's JDBC host, port, database, username, password, and TLS requirements. Use the complete provider URL for `DB_URL`; do not copy a command-line URL if it is not a JDBC URL.

Example format (replace every placeholder and preserve the provider's required TLS options):

```text
jdbc:mysql://<host>:<port>/BMS?sslMode=VERIFY_IDENTITY&serverTimezone=UTC
```

The app defaults `spring.jpa.hibernate.ddl-auto` to `update`, which creates missing tables in an existing database on startup. It does not provision the cloud database/schema itself. After a managed schema migration process is introduced, set `DDL_AUTO=validate` for production.

## 2. Deploy the backend

1. Create a Render Web Service from the GitHub repository.
2. Select branch `dev2` (or the branch you deploy), set **Root Directory** to `backend`, and choose **Docker**. The multi-stage build is defined in `backend/Dockerfile`.
3. Add the backend variables below. Use the provider's JDBC URL and credentials. Set `FRONTEND_URL` to the exact Vercel production origin, without a path or trailing slash. If you need more than one allowed origin, set `CORS_ALLOWED_ORIGINS` to a comma-separated list instead.
4. Deploy and check `https://<backend-host>/health`. It should return `status: UP` and `database: UP`.

| Variable | Required | Notes |
| --- | --- | --- |
| `PORT` | Host-provided | Render supplies this; the app binds to it. |
| `DB_URL` | Yes | Full JDBC MySQL URL, including provider TLS options. |
| `DB_USERNAME` | Yes | Database user. |
| `DB_PASSWORD` | Yes | Database password. |
| `DDL_AUTO` | Optional | Defaults to `update`; use `validate` after schema is managed separately. |
| `FRONTEND_URL` | Yes | Frontend origin used as the default CORS allow-list entry. |
| `CORS_ALLOWED_ORIGINS` | Optional | Comma-separated override for production and preview origins. |
| `EMAIL_ENABLED` | Optional | Defaults to `true`. |
| `RESEND_API_KEY` | Recommended for free hosts | Resend send-only API key; uses HTTPS and takes precedence over SMTP. |
| `MAIL_FROM` | Email sender | Required with Resend and should be on a verified sender domain; SMTP defaults it to `MAIL_USERNAME`. |
| `MAIL_HOST` | For SMTP | Defaults to `smtp.gmail.com`. |
| `MAIL_PORT` | For SMTP | Defaults to `587`. |
| `MAIL_USERNAME` | For SMTP | SMTP account username. |
| `MAIL_PASSWORD` | For SMTP | SMTP password or app password. |
| `RAZORPAY_MODE` | Optional | Set to `TEST` for test checkout. |
| `RAZORPAY_KEY_ID` | For Razorpay | Test key ID. |
| `RAZORPAY_KEY_SECRET` | For Razorpay | Test key secret. |
| `FAST2SMS_API_KEY` | For phone OTP | Required only if phone verification/SMS is used. |
| `DEMO_DATA_ENABLED` | Optional | Defaults to `true`; set `false` to disable sample data. |
| `DEMO_PAYMENT_ENABLED` | Optional | Defaults to `false`; enables the demo payment endpoints. |
| `TIXIFY_PAY_ENABLED` | Optional | Defaults to `false`; enables Tixify Pay test mode. |
| `SETUP_TOKEN` | Recommended | Protects first Super Admin setup; keep it private. |

`DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` take precedence. `MYSQL_URL`, `MYSQL_USER`, and `MYSQL_PASSWORD` remain supported for existing deployments. No `JWT_SECRET` is required: Tixify uses random opaque tokens stored as hashed, expiring database sessions. No `BACKEND_URL` is required for email verification: the current flow sends a one-time code rather than a callback link. The frontend receives the public backend URL through `VITE_API_BASE_URL`.

## 3. Deploy the frontend

1. Import the same repository into Vercel and set **Root Directory** to `frontend`.
2. Use the `Vite` framework preset, build command `npm run build`, and output directory `dist`.
3. Set `VITE_API_BASE_URL` to `https://<backend-host>/api` in Vercel for Production (and Preview if needed), then deploy.
4. Copy the Vercel production origin and set it as `FRONTEND_URL` in the backend service. Redeploy/restart the backend so the CORS allow-list is refreshed.

`frontend/vercel.json` rewrites client-side routes to `index.html`, so refreshing pages such as `/movies` does not return a static-host 404. Local Vite development uses the `/api` proxy; production should set `VITE_API_BASE_URL` explicitly.

The current email-verification flow sends a one-time code for entry in the registration form; it does not generate a redirect or callback link. Therefore `BACKEND_URL` is not currently read by the app. `VITE_API_BASE_URL` is the frontend's public backend URL setting.

## 4. Configure payment and email

- Keep `RAZORPAY_MODE=TEST` and set the Razorpay test ID and secret in backend environment settings. The frontend obtains the public key from the backend; never put the key secret in Vercel.
- The demo payment flow is disabled unless `DEMO_PAYMENT_ENABLED=true`. Tixify Pay test mode is controlled by `TIXIFY_PAY_ENABLED`.
- Email verification, password reset, and booking confirmation use Resend over HTTPS when `RESEND_API_KEY` and `MAIL_FROM` are set; otherwise the app uses SMTP when configured. Resend requires a verified sender domain for production recipients. On Render Free or Railway Free/Trial/Hobby, do not rely on SMTP: those plans block it.
- Keep all credentials in host environment settings. Do not commit `.env`, `.env.local`, or `application-local.properties`.

## 5. Smoke test

1. Open the Vercel URL and confirm movies, cities, theatres, and showtimes load.
2. Register a test account and request an email code. Confirm the code arrives, verify it, then sign in.
3. Choose a show and seats. Confirm seat availability and booking details are shown.
4. Complete a Razorpay test payment using test credentials and check the receipt and booking history.
5. Refresh a deep route such as `/bookings` to confirm the SPA rewrite works.
6. Check `/health` and backend logs if a database, CORS, email, or payment step fails.

## Free-plan caveats

- Render Free web services spin down after 15 minutes without inbound traffic and can take about a minute to wake. Render documents Free services for exploration and hobby projects, not production workloads.
- TiDB Cloud Starter is MySQL-compatible and has usage quotas; requests can be throttled when free quotas are exhausted.
- Vercel Hobby is a free plan for personal projects. Check its current eligibility and usage limits for your deployment.
- A free-tier setup is suitable for a college demo but cannot promise always-on service, mail delivery, backups, or production support.
