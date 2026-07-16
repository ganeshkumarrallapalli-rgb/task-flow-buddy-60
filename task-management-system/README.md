# Task Management System

A minimal, clean, full-stack Task Management System built for college mini-projects and interview demonstrations.

## Project Overview

Two roles: **Admin** and **User**.

- **Admin**: assigns tasks to users, reviews submitted work, approves or rejects it.
- **User**: views assigned tasks, opens reference links / images / files, writes notes, marks tasks as completed (which sends them for admin review).

Task lifecycle:

```
Pending → (user marks complete) → Needs Review → (admin) → Completed
                                                       ↘ Rejected → Pending
```

## Features

- Supabase email/password authentication
- Role-based dashboards (Admin / User)
- Assign tasks with title, description, reference link, notes, deadline, priority
- Users can add reference links, images, and file attachments when submitting
- Admin review flow (Approve / Reject with comment)
- Dashboard summary cards + recent activity
- Row-Level Security (RLS) policies on Supabase
- Seed script to auto-create demo users and tasks

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Database**: Supabase PostgreSQL
- **Auth**: Supabase Authentication
- **Storage**: Supabase Storage (for images/files)
- **Deployment**: Vercel (frontend), Render/Railway (backend), Supabase (DB)

## Folder Structure

```
task-management-system/
├── frontend/           # Static HTML / CSS / JS
├── backend/            # Express API + seed script
├── sql/                # Schema, RLS policies, seed SQL
├── README.md
├── project-info.txt
└── .gitignore
```

## Installation

### 1. Clone

```bash
git clone <your-repo-url>
cd task-management-system
```

### 2. Supabase setup

1. Create a free project at https://supabase.com
2. In the SQL Editor, run the files in this order:
   - `sql/schema.sql`
   - `sql/policies.sql`
   - `sql/seed.sql` (optional — the backend `seed.js` does the same thing)
3. Create a **Storage bucket** named `task-attachments` and make it **public**.
4. Copy your Supabase URL, `anon` key and `service_role` key from **Project Settings → API**.

See `sql/supabase.md` for the full walkthrough.

### 3. Environment variables

Copy `backend/.env.example` to `backend/.env` and fill in:

```
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
PORT=5000
```

Then open `frontend/auth.js` and set the same public values at the top:

```js
const SUPABASE_URL = "https://xxxxx.supabase.co";
const SUPABASE_ANON_KEY = "eyJ...";
```

### 4. Backend

```bash
cd backend
npm install
npm run seed      # creates demo users + tasks (idempotent)
npm start         # starts Express on http://localhost:5000
```

### 5. Frontend

The frontend is pure static HTML. Any static server works:

```bash
# from the project root
npx serve frontend
# or
cd frontend && python3 -m http.server 5500
```

Open http://localhost:5500 (or the URL the server prints).

## Demo Accounts

| Role  | Email                        | Password   |
|-------|------------------------------|------------|
| Admin | admin1@taskmanager.com       | Admin@123  |
| Admin | admin2@taskmanager.com       | Admin@123  |
| User  | alice@taskmanager.com        | User@123   |
| User  | bob@taskmanager.com          | User@123   |
| User  | charlie@taskmanager.com      | User@123   |

## Project Workflow

1. Admin logs in → sees dashboard with stats.
2. Admin assigns a task to a user.
3. User logs in → sees the task in **Pending**.
4. User opens task, reads notes/links, works on it, attaches files, clicks **Mark Completed**.
5. Task moves to **Needs Review**.
6. Admin reviews → **Approve** (→ Completed) or **Reject** (→ Pending, with comment).
7. Dashboard updates automatically.

## Screenshots

_Add screenshots of Login, Admin Dashboard, User Dashboard here._

## Future Scope

- Email notifications on assignment / approval
- Real-time updates via Supabase Realtime
- CSV / PDF reports export
- Recurring tasks
- Comment threads per task
- Mobile app (React Native / Flutter)

## Deployment

### Frontend → Vercel

1. Push repo to GitHub.
2. On Vercel, **Import Project**, set **Root Directory** to `frontend/`.
3. Framework preset: **Other**. Build command: (empty). Output directory: `.`.
4. Deploy.

### Backend → Render (or Railway)

1. New **Web Service** → connect the repo.
2. Root Directory: `backend/`.
3. Build: `npm install`. Start: `npm start`.
4. Add env vars: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
5. Deploy. Copy the URL and set it as `API_BASE` in `frontend/auth.js` if you use backend endpoints.

### Database → Supabase

Already hosted. Just run the SQL files once.

---

MIT License. Built as a learning project.