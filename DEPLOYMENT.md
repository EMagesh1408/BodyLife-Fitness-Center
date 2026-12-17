# Deployment Guide — Backend on Render · Frontend on Vercel

**Body Life Fitness Center** — Gym Management & Workout Tracking System

```
Browser ──▶ Vercel (React frontend, static)
              │  VITE_API_URL=https://<your-backend>.onrender.com/api
              ▼
           Render (Node/Express API)  ──▶  MongoDB Atlas (database)
```

> ⚠️ Render's free web service has no persistent disk and **no MongoDB**, so the
> database must be a hosted MongoDB Atlas cluster (free tier is enough for a
> small gym). Steps: 1) Atlas → 2) Render backend → 3) Vercel frontend → 4) link CORS.

---

## 1. Database — MongoDB Atlas (free)

1. Create an account at [cloud.mongodb.com](https://cloud.mongodb.com) → **Create a project** → **Build a Cluster** → choose the **Free (M0)** tier → region near you → Create.
2. **Database Access:** create a database user (username + strong password). Save the password — you need it in step 3.
3. **Network Access → Add IP Address → Allow access from anywhere** (`0.0.0.0/0`). Render has no fixed IP, so this is required. (Free cluster = demo data only.)
4. **Connect → Drivers** → copy the connection string. It looks like:

   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/gym_management?retryWrites=true&w=majority
   ```

   Replace `<username>` / `<password>` with your DB user. Keep `/gym_management` (database name) in the path before `?`.

### Initialise Atlas (run once, from your PC) — admin from `.env`, no demo data
```powershell
cd "GYM Website\backend"
$env:MONGO_URI = "mongodb+srv://<username>:<password>@<cluster>.mongodb.net/gym_management?retryWrites=true&w=majority"
npm run seed
```
This removes any legacy demo accounts/data, seeds the workout library, and creates the **only** pre-created account — the admin defined by `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `ADMIN_EMAIL` in `backend/.env`. The server re-syncs that admin from `.env` on every start, so set those env vars on Render too. Members join via Register or Admin → Add member. (The workout library also auto-seeds on first server start.)

---

## 2. Backend — Render

1. Push this project to GitHub (root folder containing `frontend/` and `backend/`).
2. [render.com](https://render.com) → **New +** → **Web Service** → connect the GitHub repo.
3. Configure:
   | Setting | Value |
   |---|---|
   | Name | `body-life-backend` (any name; becomes your URL) |
   | Region | closest to you |
   | Branch | `main` |
   | **Root Directory** | `backend` |
   | Runtime | Node |
   | **Build Command** | `npm install` |
   | **Start Command** | `npm start` |
   | Health Check Path | `/api/health` |
4. **Environment Variables** (Advanced → Add Environment Variable):
   | Key | Value |
   |---|---|
   | `MONGO_URI` | your Atlas connection string from step 1 |
   | `JWT_SECRET` | a long random secret (generate one — **not** the dev value in `.env`) |
   | `ADMIN_USERNAME` | admin login username (the server creates/syncs this admin from `.env` on every start) |
   | `ADMIN_PASSWORD` | admin password (stored only here, bcrypt-hashed in DB) |
   | `ADMIN_EMAIL` | admin email (can also log in with username) |
   | `ADMIN_NAME` | admin display name |
   | `JWT_EXPIRES_IN` | `7d` |
   | `NODE_ENV` | `production` |
   | `CLIENT_URL` | *(fill in after step 3, e.g. `https://body-life.vercel.app` — no trailing slash)* |
   | `PORT` | **leave unset** — Render injects it automatically |
5. **Create Web Service.** Wait for `Your service is live 🎉`, then test:
   `https://body-life-backend.onrender.com/api/health` → `{"status":"ok",...}`

   > Free tier sleeps after ~15 min idle; the first request after that takes ~30–60s while it wakes. Normal for the free plan.

---

## 3. Frontend — Vercel

1. [vercel.com](https://vercel.com) → **Add New… → Project** → import the same GitHub repo.
2. Configure:
   | Setting | Value |
   |---|---|
   | **Root Directory** | `frontend` |
   | Framework Preset | Vite |
   | Build Command | `npm run build` (auto-detected) |
   | Output Directory | `dist` (auto-detected) |
3. **Environment Variables:**
   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `https://body-life-backend.onrender.com/api` (your Render URL + `/api`) |
   
   ⚠️ Vite bakes env vars in **at build time** — set this *before* the first deploy, and redeploy after changing it.
4. Deploy. `frontend/vercel.json` (already in this repo) adds the SPA rewrite, so refreshing or deep-linking `/dashboard`, `/workout` etc. works instead of 404-ing.

---

## 4. Link frontend ↔ backend (CORS)

1. Copy your Vercel domain, e.g. `https://body-life.vercel.app`.
2. On **Render → body-life-backend → Environment**, set `CLIENT_URL` to that domain (entries can also be comma-separated, e.g. `http://localhost:5173,https://body-life.vercel.app` to keep local dev working).
3. Render redeploys automatically on save. No code change needed — `backend/server.js` accepts a single URL or a comma-separated list.

## 5. Verify production
- [ ] Open your Vercel URL on desktop and phone — login page loads with animations
- [ ] Log in with the admin username from `ADMIN_USERNAME` in `.env` → lands on Admin Panel
- [ ] Register a test member account → Dashboard loads real data (proves Vercel → Render → Atlas chain)
- [ ] Check in on Attendance, tick exercises on Workout, refresh the page (should stay on the same screen, no 404)
- [ ] Log out → logout animation → login screen

## 6. Custom domain (optional)
- **Vercel:** Project → Settings → Domains → add your domain, follow the DNS CNAME instructions.
- **Render:** Settings → Custom Domains → add e.g. `api.yourdomain.com` (DNS CNAME to the `*.onrender.com` host), then update `VITE_API_URL` on Vercel and `CLIENT_URL` on Render accordingly, and redeploy both.

## Updating after changes
Push to GitHub `main` → Render and Vercel both auto-redeploy. For a Vite env change on Vercel: Settings → Environment Variables → *Redeploy* (Deployments tab → ⋯ → Redeploy) so the new value is baked in.

## Troubleshooting
| Symptom | Fix |
|---|---|
| Login spinner forever / network errors in browser console | `VITE_API_URL` wrong or missing `/api` suffix; redeploy Vercel after fixing |
| `CORS: origin not allowed` in Render logs | `CLIENT_URL` on Render ≠ your exact Vercel URL (scheme + no trailing slash) |
| Render app crashes on boot with Mongo error | `MONGO_URI` wrong, or Atlas **Network Access** not set to `0.0.0.0/0` |
| Refreshing `/dashboard` on Vercel gives 404 | `frontend/vercel.json` missing — it's included in this repo; ensure Root Directory = `frontend` |
| First load very slow | Render free tier waking from sleep — wait ~1 min and retry |
| Login works locally but not in production | Check Render logs; confirm `JWT_SECRET` is set (any long random value) |

---
© Body Life Fitness Center. All rights reserved. Developed by **Magesh Kumar E**.
