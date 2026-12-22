# Tixify — Free Deployment Guide (TiDB Cloud Starter + Render + Vercel)

This guide walks through deploying **Tixify** at **₹0** using:
- **Database:** TiDB Cloud Starter (MySQL 8.0-compatible)
- **Backend:** Render Free Web Service (Spring Boot + Docker)
- **Frontend:** Vercel Hobby (React + Vite)

---

## 1. Create a Free TiDB Cloud Starter Database

1. Sign up / log in at [tidbcloud.com](https://tidbcloud.com) (no credit card required).
2. Click **Create Cluster** → choose **Serverless / Starter** (Free tier).
3. Select a cloud region close to your Render backend (for example, **Singapore** or **Mumbai / AWS ap-south-1** if available).
4. Once the cluster is ready, click **Connect**:
   - Click **Generate Password** (save the generated password securely — it is shown once).
   - Select **JDBC** / **General** connection details and note:
     - **Host** (e.g., `gateway01.ap-southeast-1.prod.aws.tidbcloud.com`)
     - **Port** (`4000`)
     - **Username** (e.g., `2xyz...root`)
     - **Database name** (`test`, or create `BMS` inside TiDB SQL Editor with `CREATE DATABASE IF NOT EXISTS BMS;`)
5. Build your `MYSQL_URL` with TLS enabled:
   ```text
   jdbc:mysql://<TIDB_HOST>:4000/BMS?useSSL=true&requireSSL=true&serverTimezone=UTC
   ```
   *(If you use the default `test` database instead of `BMS`, replace `/BMS` with `/test`.)*

---

## 2. Deploy the Backend on Render (Docker)

1. Push your latest code to GitHub (make sure `main` or your deploy branch has the latest commits).
2. Sign up / log in at [render.com](https://render.com).
3. Click **New +** → **Web Service** → connect your GitHub repository.
4. Configure the service:
   - **Name:** `tixify-backend` (or any name)
   - **Branch:** `main`
   - **Root Directory:** `backend`
   - **Runtime:** **Docker** (uses `backend/Dockerfile`)
   - **Instance Type:** **Free**
   - **Health Check Path:** `/health`
5. Add **Environment Variables** in Render:

| Variable | Required | Value / Notes |
| :--- | :--- | :--- |
| `MYSQL_URL` | **Yes** | `jdbc:mysql://<TIDB_HOST>:4000/BMS?useSSL=true&requireSSL=true&serverTimezone=UTC` |
| `MYSQL_USER` | **Yes** | Your TiDB Cloud username |
| `MYSQL_PASSWORD` | **Yes** | Your TiDB Cloud password |
| `CORS_ALLOWED_ORIGINS` | **Yes** | Your Vercel URL, e.g. `https://tixify.vercel.app` (temporarily `*` before Vercel is created, then update) |
| `DDL_AUTO` | Optional | `update` (default; switch to `validate` after initial table creation if desired) |
| `DEMO_DATA_ENABLED` | Optional | `true` for initial demo cities/shows, or `false` for clean production |
| `DEMO_PAYMENT_ENABLED` | Optional | `true` for academic demo QR checkout; set `false` in real-money production |
| `SETUP_TOKEN` | Recommended | Secret one-time token required in `X-Admin-Setup-Token` header for `/api/users/admin/register` |
| `EMAIL_ENABLED` | Optional | `true` or `false` |
| `MAIL_HOST` | If email on | `smtp.gmail.com` |
| `MAIL_PORT` | If email on | `587` |
| `MAIL_USERNAME` | If email on | Your Gmail / SMTP username |
| `MAIL_PASSWORD` | If email on | Your Gmail App Password |
| `MAIL_FROM` | If email on | Sender email address |
| `RAZORPAY_KEY_ID` | Optional | Razorpay test/live key ID (Demo QR payment works without this) |
| `RAZORPAY_KEY_SECRET` | Optional | Razorpay secret |
| `FAST2SMS_API_KEY` | Optional | Fast2SMS API key (for SMS) |

6. Click **Create Web Service**.
7. Wait for the Docker build & startup to finish, then verify the health endpoint in your browser:
   ```text
   https://<your-render-service>.onrender.com/health
   ```
   Expected response:
   ```json
   {"application":"Tixify","status":"UP","database":"UP"}
   ```
8. **Create the first Super Admin securely** (if `SETUP_TOKEN` is set in Render, do **not** put it in any URL; send it in the `X-Admin-Setup-Token` header once):
   ```bash
   curl -X POST "https://<your-render-service>.onrender.com/api/users/admin/register" \
     -H "Content-Type: application/json" \
     -H "X-Admin-Setup-Token: <YOUR_SETUP_TOKEN>" \
     -d '{"name":"Admin","email":"admin@example.com","phone":"9876543210","password":"<MIN_8_CHAR_PASSWORD>"}'
   ```
   Once created, `isAdminSetupAvailable()` becomes `false` permanently and `/admin-register` cannot be reused.

---

## 3. Deploy the Frontend on Vercel (React + Vite)

1. Sign up / log in at [vercel.com](https://vercel.com).
2. Click **Add New…** → **Project** → import your GitHub repository.
3. Configure the project:
   - **Framework Preset:** **Vite**
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add **Environment Variable**:
   - **Name:** `VITE_API_BASE_URL`
   - **Value:** `https://<your-render-service>.onrender.com/api`
5. Click **Deploy**.
6. Copy your live Vercel URL (e.g., `https://tixify-frontend.vercel.app`), go back to **Render → Environment**, set `CORS_ALLOWED_ORIGINS` to that exact Vercel URL (no trailing slash), and save so Render restarts with strict CORS.

---

## 4. Test the Deployed Application

1. **Health check:** Open `https://<render-url>/health` and confirm `"database": "UP"`.
2. **Movie discovery:** Open your Vercel URL → verify cities, movies, and search work.
3. **Auth:** Register a new customer (or log in) → verify session persists across refresh.
4. **Booking & seat lock:** Open a movie → pick a show → select seats → start Demo Payment (or Razorpay test checkout) → confirm receipt & QR code appear in **My Bookings**.
5. **SPA routing:** Refresh on `/movies` or `/bookings` directly — `vercel.json` should serve the React app without a 404.
6. **Portals:** Test `/admin-login` (Super Admin) and `/theatre-admin` (Theatre Manager).

---

## 5. Common Deployment Errors & Solutions

| Error | Cause | Solution |
| :--- | :--- | :--- |
| **CORS error in browser console** | `CORS_ALLOWED_ORIGINS` doesn't match Vercel URL | Set `CORS_ALLOWED_ORIGINS=https://your-app.vercel.app` (exact origin, no trailing `/`). |
| **TiDB SSL / connection error** | Missing TLS flag in JDBC URL | Ensure `MYSQL_URL` includes `?useSSL=true&requireSSL=true`. |
| **First API request takes 30–50s** | Render free tier sleeps after 15 min inactivity | Normal on free tier; wait ~45s for wake-up on the first visit. |
| **Render container `Exit 137` (OOM)** | JVM exceeded 512 MB free-tier RAM | `backend/Dockerfile` already sets `-XX:MaxRAMPercentage=75.0`. Keep `DB_POOL_SIZE=5`. |
| **404 on page refresh in Vercel** | Missing SPA rewrite | Verify `frontend/vercel.json` is present and Root Directory is `frontend`. |
| **Frontend calls `localhost:8081`** | `VITE_API_BASE_URL` missing during Vercel build | Add `VITE_API_BASE_URL` in Vercel Project Settings → Environment Variables and **Redeploy**. |

---

## 6. Free-Tier Limitations

- **Render Free Web Service:** Spins down after 15 minutes of inactivity (~30–60s cold start on next request); 512 MB RAM; 750 free instance hours/month.
- **TiDB Cloud Starter:** Free storage & RU quota limits (plenty for academic demos), and idle connections are closed periodically (handled via HikariCP `max-lifetime`).
- **Vercel Hobby:** Non-commercial / academic use, 100 GB bandwidth/month.
