# Wellnest — BMI & Health Dashboard (with accounts)

React + TypeScript + Vite frontend, FastAPI backend, **MongoDB** database.

- Register, log in and log out (passwords are stored as bcrypt hashes; sessions use signed JWT tokens; logging out revokes the token on the server).
- Nothing in the app is visible until you are logged in.
- Every BMI calculation / ML estimate is saved to MongoDB for **your account only** and shown on your dashboard and history page.
- Experimental Random Forest estimate (trained on synthetic demonstration data — not medical advice).
- **Separate admin area** (`/admin/login`): visitor statistics, full user management (create, edit, suspend, delete), posts, activity log and settings.
- **Posts by the admin**: write lessons about exercise, sport and nutrition with pictures (uploaded to MongoDB), YouTube videos/playlists (embedded) and links. Users read them in **Learn**.
- **Pictures of physical exercises**: the *Activity guide* shows 6 illustrated exercises (start and finish positions) with steps, plus sports guides.
- **Eating complete foods**: the *Nutrition guide* shows a balanced-plate chart, local meal ideas and YouTube lessons.

## Folder layout

```
Wellnest-BMI-Health-Dashboard/
├── client/              React app
├── server/              FastAPI app (main.py, database.py, security.py, model.pkl, .env)
├── docker-compose.yml   optional local MongoDB
└── README.md
```

## Requirements

- Node.js 20.19+ or 22.12+
- Python 3.11 or 3.12
- MongoDB (local install, Docker, or a free MongoDB Atlas cluster)

## 1. Start MongoDB

Pick one:

- **Installed MongoDB Community Server:** make sure the service is running (default `mongodb://127.0.0.1:27017`).
- **Docker:** `docker compose up -d` in this folder.
- **MongoDB Atlas:** create a free cluster, allow your IP, and put its connection string in `server/.env` as `MONGODB_URI`.

The database `wellnest` and its collections (`users`, `assessments`, `revoked_tokens`, `posts`, `visits`, `media`) are created automatically.

## 2. Start the backend

```bash
cd server
python -m venv .venv
```

Activate it — Windows PowerShell: `.venv\Scripts\Activate.ps1` · Windows CMD: `.venv\Scripts\activate.bat` · macOS/Linux: `source .venv/bin/activate`

```bash
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

You should see `MongoDB connected: ...`. Check http://127.0.0.1:8000/health — it reports `"database": "connected"`.
API docs: http://127.0.0.1:8000/docs

`server/.env` is already filled in with a generated `JWT_SECRET`. Change it (and `MONGODB_URI` if needed) before deploying anywhere.

## 3. Start the frontend

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173, click **Create an account**, register, and you are taken to the dashboard. Use **Log out** (top right or *My account*) to sign out.

The frontend expects the API at `http://127.0.0.1:8000`. To change it, copy `client/.env.example` to `client/.env` and edit `VITE_API_URL`.

## Administrator area (separate login)

The administrator does **not** use the normal login page. The admin area has its own address, its own login, its own session and its own look:

- **Admin login:** `http://localhost:5173/admin/login` (a small "Administrator?" link is also on the user login page).
- Administrator accounts **cannot** sign in on the normal login page, and normal users cannot open `/admin`. The two sessions are independent (different tokens), and an admin session lasts 8 hours.
- The first administrator comes from `server/.env`: set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (already filled in; **change the password**). It is created or updated every time the server starts. After 5 wrong passwords the login is blocked for 15 minutes.

What the administrator can do:

| Menu | Actions |
| --- | --- |
| **Overview & visitors** | total visits, unique visitors, today / 7 / 30 days, daily chart, devices, referrers, entry pages, most viewed posts, newest users |
| **Users** | search and filter; **create** accounts (user or administrator); **edit** name, e-mail, role; **reset a password**; **suspend / re-activate**; **sign a user out everywhere**; **delete** an account; view and delete a user's saved assessments |
| **Posts** | create, edit, preview, publish/unpublish and delete lessons with pictures (stored in MongoDB), embedded YouTube videos and links |
| **Activity log** | every admin login (also failed ones) and every change made in the admin area |
| **Settings** | open or close public registration |

Safety rules built in: you cannot delete, suspend or demote yourself, there is always at least one active administrator, and suspending a user or resetting a password ends that user's sessions immediately. Your own password and e-mail are managed in `server/.env`.

Visitor counting: each browser session is counted once when the app opens (also on the login and register pages, so people who never register are included). The browser sends only a random anonymous id, the page path and the referring website. **No IP address, name or e-mail is stored**, bots are ignored, and the admin area is never counted. Change the time zone with `TZ_OFFSET` in `server/.env` (Rwanda is `+02:00`).

## API summary

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | no | API + database status |
| POST | `/auth/register` | no | create account → token + user |
| POST | `/auth/login` | no | log in → token + user |
| GET | `/auth/me` | yes | current user |
| POST | `/auth/logout` | yes | revoke the current token |
| GET / POST / DELETE | `/assessments` | yes | list / save / clear your assessments |
| POST | `/predict` | yes | experimental ML estimate |
| POST | `/visits` | no | count a visit (anonymous) |
| GET | `/posts`, `/posts/{id}` | yes | published lessons |
| POST | `/posts/{id}/view` | yes | count a post view |
| GET | `/media/{id}` | no | an uploaded picture |
| GET | `/settings` | no | is registration open? |
| POST | `/admin/login` | no | administrator login (admin token) |
| GET | `/admin/me`, POST `/admin/logout` | admin | admin session |
| GET | `/admin/stats` | admin | visitor and app statistics |
| GET / POST | `/admin/users` | admin | list (search, filter, pages) / create users |
| GET / PUT / DELETE | `/admin/users/{id}` | admin | view / edit / delete a user |
| POST | `/admin/users/{id}/sign-out` | admin | end all sessions of a user |
| DELETE | `/admin/users/{id}/assessments`, `/admin/assessments/{id}` | admin | remove assessments |
| GET / POST / PUT / DELETE | `/admin/posts` | admin | manage posts |
| POST | `/admin/upload` | admin | upload a picture |
| GET | `/admin/activity` | admin | activity log |
| GET / PUT | `/admin/settings` | admin | system settings |

## Troubleshooting

- **"The database is unavailable"** — MongoDB is not running or `MONGODB_URI` in `server/.env` is wrong. Restart the backend after changing `.env`.
- **"Cannot reach the backend"** — start the FastAPI server and check `VITE_API_URL`.
- **CORS error** — put the exact frontend origin in `CORS_ORIGINS` in `server/.env`.
- **Cannot log in as administrator** — use `/admin/login` (not the normal login page) with exactly `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `server/.env`, and restart the backend after editing that file. If MongoDB was offline at start-up, the admin account is created on the next login or health check once MongoDB is back.
- **YouTube video does not play** — some owners disable embedding; use the "Open on YouTube" link under the video.
- **You are logged out after restarting the backend** — only happens if `JWT_SECRET` changed or is missing.
- **Frontend build/install fails** — use a supported Node.js version, delete `node_modules`, run `npm install` again.
