# Supabase Setup

1. Create a project at https://supabase.com (free tier is fine).
2. Open **SQL Editor** and run:
   1. `schema.sql`
   2. `policies.sql`
3. Open **Storage** → **New bucket** → name it `task-attachments`, mark it **Public**.
4. Open **Project Settings → API** and copy:
   - Project URL          → `SUPABASE_URL`
   - `anon` public key    → `SUPABASE_ANON_KEY`
   - `service_role` key   → `SUPABASE_SERVICE_ROLE_KEY` (server only, keep secret!)
5. Paste them into `backend/.env` and into `frontend/auth.js` (only URL + anon key on the frontend).
6. From `backend/`, run `npm install && npm run seed` to create the demo users and tasks.

Auth settings:
- **Authentication → Providers → Email**: enable email + password.
- **Authentication → URL Configuration**: add your local frontend URL (e.g. `http://localhost:5500`) to the allowed redirect URLs.
- For a smoother demo, disable **"Confirm email"** so demo accounts can log in immediately.