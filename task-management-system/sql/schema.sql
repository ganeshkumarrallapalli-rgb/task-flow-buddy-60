-- =========================================================
-- Task Management System - Schema
-- Run this in the Supabase SQL editor.
-- =========================================================

-- profiles: one row per authenticated user
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null,
  email      text not null unique,
  role       text not null default 'user' check (role in ('admin','user')),
  created_at timestamptz not null default now()
);

-- tasks
create table if not exists public.tasks (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  description    text,
  reference_link text,
  notes          text,
  deadline       date,
  status         text not null default 'Pending'
                   check (status in ('Pending','Needs Review','Completed')),
  priority       text not null default 'Medium'
                   check (priority in ('Low','Medium','High')),
  assigned_to    uuid not null references public.profiles(id) on delete cascade,
  assigned_by    uuid references public.profiles(id) on delete set null,
  admin_comment  text,
  attachments    jsonb not null default '[]'::jsonb,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists tasks_assigned_to_idx on public.tasks(assigned_to);
create index if not exists tasks_status_idx      on public.tasks(status);

-- keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

-- Grants (required for the Data API to reach the tables)
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.tasks    to authenticated;
grant all on public.profiles to service_role;
grant all on public.tasks    to service_role;