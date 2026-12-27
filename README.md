# Body Life Fitness Center — Gym Management & Workout Tracking System

A complete, production-quality web app for a small gym (≈4–10 members): JWT auth with admin/member roles, live attendance (check-in/check-out), and a **smart weekly workout checklist** — complete 4 of 8 chest exercises today, the remaining 4 stay pending and are shown next session in the same week. Starting a new week never deletes history.

## Stack
- **Frontend:** React + Vite · JavaScript · Axios · React Router DOM · premium dark/light theme
- **Backend:** Node.js · Express · REST API · JWT · bcrypt
- **Database:** MongoDB via Mongoose (all data access goes through the REST API)

## Quick start
Prerequisites: Node 18+ and MongoDB — `backend/.env` already points to the hosted MongoDB Atlas cluster (`MONGO_URI`).

```bash
npm run install-all        # installs root, frontend, backend
npm run seed               # removes any legacy demo data + ensures the admin account from backend/.env (once)
npm run server             # API on http://localhost:5000  (terminal 1)
npm run client             # web app on http://localhost:5173 (terminal 2)
```

Open http://localhost:5173 and log in as the admin. **There are no demo accounts** — the only pre-created login lives in `backend/.env`:

| Role | Username | Password |
|------|----------|----------|
| Admin | `ADMIN_USERNAME` in `backend/.env` | `ADMIN_PASSWORD` in `backend/.env` |

> The 8-category / 64-exercise workout library is seeded automatically on first backend start. Members join via the Register page, or the admin adds them in Admin Panel → Add member. The server also re-syncs the admin account from `.env` on every start (`backend/utils/ensureAdmin.js`).

## Features
- **Auth & members** — register/login, bcrypt hashing, JWT, protected routes + APIs, profile management, admin member CRUD (add/edit/deactivate/remove).
- **Attendance** — one-tap check-in/check-out stamped with the **current date + time** (shown everywhere as date *and* time, e.g. "Tue, 22 Dec 2026 · 6:30 AM"), live clock & in-gym elapsed timer, duplicate active check-in blocked (409), live "who's inside", daily/weekly(7d)/monthly(30d) stats, specific-date filtering (`?date=YYYY-MM-DD`), permanent history. API rows carry `date`, `checkInDate`, `checkOutDate` and `durationMinutes`.
- **Smart workout tracking** — Chest, Back, Shoulders, Biceps, Triceps, Legs, Abs, Cardio × 6–8 exercises with variations. Per-member **weekly cycles** (Mon–Sun) snapshot the library; tick exercises off, log sets/reps/weight per exercise, remaining exercises stay pending for the next session. New weeks are new documents — history is preserved forever.
- **Live dashboard** — total members, currently inside, today's check-ins, recent check-outs, today's workout activity, weekly attendance chart, personal + gym-wide workout progress.
- **Admin panel** — member management, all attendance records, per-member workout reports, workout category/exercise library management, gym settings (name, hours, capacity).
- **UI/UX (v2)** — premium dark athletic glass design: photo-backed heroes (dashboard/workout/attendance/profile), animated progress rings, SVG icon system, live clock in the topbar, floating pill mobile nav, quick-action cards, sticky workout toolbar with muscle-group jump-nav, password show/hide + strength meter, member search & CSV export in attendance, member search/filters + segmented tabs in Admin, friendly empty states, per-page tab titles & scroll reset — all fully responsive with dark & light themes.

## API overview
| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/register` · `/login` | public |
| GET/PUT | `/api/auth/me` · `/profile` · `/change-password` | logged in |
| POST | `/api/attendance/check-in` · `/check-out` | logged in |
| GET | `/api/attendance/current` · `/status` · `/stats?days=7\|30` · `/my` | logged in |
| GET | `/api/attendance?range=today\|week\|month\|all` | logged in (admin = all) |
| GET | `/api/workouts/weekly` · `/history` · `/categories` | logged in |
| POST | `/api/workouts/toggle` · `/log` · `/new-week` | logged in |
| CRUD | `/api/workouts/categories`, `/exercises` · `/api/users` | admin |
| GET | `/api/workouts/admin/progress` | admin |
| GET/PUT | `/api/settings` | logged in / admin |
| GET | `/api/dashboard` · `/api/health` | logged in / public |

## Structure
```
gym-management-system/
├── frontend/  (Vite + React: src/pages, components/{common,dashboard,workout,attendance}, layouts, services/api.js, context, hooks, utils)
└── backend/   (Express: config/db.js, models, controllers, routes, middleware, utils, services/, server.js, seed.js)
```

## Configuration
- `backend/.env` — `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`
- `frontend/.env` — `VITE_API_URL` (default `http://localhost:5000/api`)

⚠️ Change `JWT_SECRET` before any real deployment.

## Deployment (Render + Vercel)
See **[DEPLOYMENT.md](DEPLOYMENT.md)** for the full step-by-step guide: MongoDB Atlas → backend on Render → frontend on Vercel, including env vars, CORS linking, and troubleshooting.

---
© 2026 Body Life Fitness Center. All rights reserved. Developed by **Magesh Kumar E** · **Magesh Creation**.
