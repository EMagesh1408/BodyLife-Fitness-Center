# Body Life Fitness Center — Gym Management & Workout Tracking System

A complete, production-quality web app for a small gym (≈4–10 members): JWT auth with admin/member roles, live attendance (check-in/check-out), and a **smart weekly workout checklist** — complete 4 of 8 chest exercises today, the remaining 4 stay pending and are shown next session in the same week. Starting a new week never deletes history.

## Stack
- **Frontend:** React + Vite · JavaScript · Axios · React Router DOM · premium dark/light theme
- **Backend:** Node.js · Express · REST API · JWT · bcrypt
- **Database:** MongoDB via Mongoose (all data access goes through the REST API)

## Quick start
Prerequisites: Node 18+ and a MongoDB URI (Atlas free tier works — see [DEPLOYMENT.md](DEPLOYMENT.md)).

```bash
npm run install-all                      # installs root, frontend, backend
cp backend/.env.example backend/.env     # then fill in MONGO_URI, JWT_SECRET, ADMIN_* (PowerShell: Copy-Item backend/.env.example backend/.env)
cp frontend/.env.example frontend/.env   # optional locally; the app defaults to http://localhost:5000/api
npm run seed                             # removes any legacy demo data + ensures the admin account from backend/.env (once)
npm run server                           # API on http://localhost:5000  (terminal 1)
npm run client                           # web app on http://localhost:5173 (terminal 2)
npm run check                            # verify: production frontend build + backend syntax check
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
- **Fitness tools** — BMI (category, healthy range, BMI Prime), BMR/TDEE & daily calorie/macro/water targets (Mifflin-St Jeor) from height/weight/age/gender/activity/goal in Profile; estimated workout kcal per exercise (`frontend/src/utils/fitness.js`, mirrored in `backend/utils/fitness.js`).
- **Custom weekly plans** — fixed rotation (pick how many exercises per category per week) or a fully custom plan (choose exact exercises per category) in Workout → "Customize your 1-week plan" (`/api/workouts/my-plan`).
- **Favorites & push notifications** — star members; get a web-push alert when a favorite checks in/out (VAPID + service worker; toggle in Profile → Account). Dashboard shows favorites' live status.
- **PWA** — installable manifest + service worker (`frontend/public/manifest.webmanifest`, `sw.js`); production-only offline shell caching.
- **iPhone / iOS** — works in Safari and as an installed Home Screen app ("Add to Home Screen"): safe-area (notch/home-indicator) padding, dynamic viewport height (`dvh`), 16px inputs (no focus-zoom), per-device launch splash screens. Push alerts on iPhone require iOS 16.4+ **and** opening the installed app — Safari tabs cannot receive web push; Profile shows this guidance automatically.
- **Admin panel** — member management, all attendance records, per-member workout reports, workout category/exercise library management, gym settings (name, hours, capacity).
- **UI/UX** — Apple/Samsung-inspired premium design: dark & light themes, Sora/Inter typography, glass topbar, lime accent, animated progress, fully responsive (mobile sidebar).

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
| GET/PUT | `/api/workouts/my-plan` | logged in |
| CRUD | `/api/workouts/categories`, `/exercises` · `/api/users` | admin |
| GET | `/api/workouts/admin/progress` | admin |
| GET | `/api/users/members` · `/me/favorites` (POST/DELETE add/remove) | logged in |
| GET/PUT | `/api/settings` · `/api/push/preferences` | logged in / admin for settings PUT |
| GET/POST | `/api/push/vapid-public-key` · `/subscribe` · `/unsubscribe` | logged in |
| GET | `/api/dashboard` · `/api/health` | logged in / public |

## Feature map (where to find things)
| Feature | Screen | Backend |
|---|---|---|
| Auth, profile, password, avatar | Login / Register / Profile | `routes/authRoutes.js` → `controllers/authController.js`, `models/User.js` |
| Attendance check-in/out & history | Attendance | `routes/attendanceRoutes.js` → `controllers/attendanceController.js`, `models/Attendance.js` |
| Weekly workout cycles, tick-offs, set/rep/weight logs | Workout, WorkoutHistory | `routes/workoutRoutes.js` → `controllers/workoutController.js`, `models/WorkoutCycle.js`, `utils/week.js` |
| Workout library (8 categories, 64 exercises) | Admin → Categories & exercises | `models/WorkoutCategory.js` / `Exercise.js`, seeded from `utils/seedData.js` |
| Custom/fixed weekly plan | Workout → Customize plan | `GET/PUT /api/workouts/my-plan`, fields on `models/User.js` |
| Dashboard stats & charts | Dashboard | `routes/dashboardRoutes.js` → `controllers/dashboardController.js` |
| BMI, calories/macros, kcal estimates | Profile (BMI), Workout rows | `frontend/src/utils/fitness.js` + `backend/utils/fitness.js` |
| Favorites & web-push alerts | Dashboard, Profile | `routes/userRoutes.js`, `routes/pushRoutes.js` → `controllers/pushController.js`, `utils/push.js`, `frontend/src/services/push.js` |
| Member CRUD & gym settings | Admin Panel | `routes/userRoutes.js`, `routes/settingsRoutes.js` → `models/GymSettings.js` |
| Theme (dark/light), auth state, API client | all pages | `frontend/src/hooks/useTheme.js`, `context/AuthContext.jsx`, `services/api.js` |

## Structure
```
BodyLife-Fitness-Center/
├── frontend/  Vite + React (JS)
│   ├── public/                 PWA manifest, service worker, icons
│   └── src/
│       ├── pages/              Login, Register, Dashboard, Attendance, Workout, WorkoutHistory, Profile, AdminDashboard
│       ├── components/         common/ (Modal, Avatar, StatCard, FavoriteButton, ProtectedRoute), dashboard/WeeklyChart, workout/ (ExerciseRow, ExerciseGuide), attendance/AttendanceRow
│       ├── layouts/MainLayout.jsx   sidebar + mobile bottom nav
│       ├── context/AuthContext.jsx  login state
│       ├── services/           api.js (axios client), push.js (web-push subscription)
│       ├── hooks/useTheme.js · utils/ (date.js, fitness.js) · assets/ (logo, workout photos)
│       └── App.jsx             routes: /login /register /dashboard /attendance /workout /workout-history /profile /admin
└── backend/   Express + Mongoose
    ├── config/db.js            Mongo connection
    ├── models/                 User, Attendance, WorkoutCycle, WorkoutCategory, Exercise, GymSettings, PushSubscription
    ├── controllers/            auth, user, attendance, workout, dashboard, settings, push
    ├── routes/                 one router per resource, mounted in server.js
    ├── middleware/auth.js      protect (JWT) + adminOnly + error handler
    ├── utils/                  ensureAdmin, generateToken, seedData, week, fitness, push
    ├── server.js               app entry (CORS, JSON, routes, seed-on-boot, listen)
    └── seed.js                 one-off DB reset/seed script
```

## Working on this project — common recipes
- **Add a page:** create `frontend/src/pages/MyPage.jsx`, add its route in `frontend/src/App.jsx` inside `<MainLayout>` wrapped in `<ProtectedRoute>` (add `adminOnly` for admins), and add a nav entry in `frontend/src/layouts/MainLayout.jsx`.
- **Add an API endpoint:** add the route in the matching `backend/routes/*Routes.js`, implement it in the matching controller, and call it from `frontend/src/services/api.js` (axios instance with the JWT interceptor).
- **Add a data field:** extend the Mongoose schema in `backend/models/`, then update the controller (allow-list fields) and the page that edits/displays it. Weekly workout data is snapshotted per cycle — library edits only affect future weeks.
- **Add a workout category/exercise:** Admin Panel → Categories & exercises (no code change), or edit `backend/utils/seedData.js` for the auto-seeded defaults.
- **Run a syntax/build check:** `npm run check` from the root.
- **Reset the DB:** `npm run seed` (backend) — removes legacy demo data and re-syncs the admin from `backend/.env`.

## Configuration
Copy the examples and fill them in: `backend/.env.example` → `backend/.env`, `frontend/.env.example` → `frontend/.env`.
- `backend/.env` — `PORT`, `NODE_ENV`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `ADMIN_USERNAME/PASSWORD/EMAIL/NAME`, optional `VAPID_PUBLIC_KEY/PRIVATE_KEY/SUBJECT` (web push)
- `frontend/.env` — `VITE_API_URL` (default `http://localhost:5000/api`)

⚠️ Change `JWT_SECRET` before any real deployment.

## Deployment (Render + Vercel)
See **[DEPLOYMENT.md](DEPLOYMENT.md)** for the full step-by-step guide: MongoDB Atlas → backend on Render → frontend on Vercel, including env vars, CORS linking, and troubleshooting.

---
© 2026 Body Life Fitness Center. All rights reserved. Developed by **Magesh Kumar E** · **Magesh Creation**.
