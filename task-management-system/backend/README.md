# Backend

Express API for the Task Management System.

## Setup

```bash
npm install
cp .env.example .env      # fill in Supabase keys
npm run seed              # create demo users + tasks (idempotent)
npm start                 # http://localhost:5000
```

## Endpoints

| Method | Path              | Description                     |
|--------|-------------------|---------------------------------|
| POST   | /login            | Email + password login          |
| POST   | /signup           | Register (name, email, pw, role)|
| POST   | /logout           | Invalidate session (client-side)|
| GET    | /dashboard        | Aggregated stats                |
| GET    | /users            | List all users (admin only)     |
| POST   | /tasks            | Create a task (admin only)      |
| GET    | /tasks            | List tasks (scoped by role)     |
| PUT    | /tasks/:id        | Update task / status            |
| DELETE | /tasks/:id        | Delete task (admin only)        |

All protected endpoints expect an `Authorization: Bearer <access_token>` header
containing the Supabase access token returned by `/login`.

> The frontend can also talk to Supabase directly with the anon key; this
> Express layer is provided so you can demonstrate a "real" backend if needed.