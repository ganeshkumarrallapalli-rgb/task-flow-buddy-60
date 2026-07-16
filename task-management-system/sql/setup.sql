-- =========================================================
-- Task Management System — ONE-SHOT SETUP
-- Paste this whole file into: Supabase Dashboard → SQL Editor → Run
-- Safe to run multiple times.
-- =========================================================

-- ---------- SCHEMA ----------
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null,
  email      text not null unique,
  role       text not null default 'user' check (role in ('admin','user')),
  created_at timestamptz not null default now()
);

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

-- ---------- TRIGGERS ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end; $$;

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

-- Auto-create profile row on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)),
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'user')
  )
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- GRANTS ----------
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.tasks    to authenticated;
grant all on public.profiles to service_role;
grant all on public.tasks    to service_role;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.tasks    enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

drop policy if exists "profiles read own or admin" on public.profiles;
create policy "profiles read own or admin" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles insert self" on public.profiles;
create policy "profiles insert self" on public.profiles for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "profiles update own or admin" on public.profiles;
create policy "profiles update own or admin" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists "tasks select" on public.tasks;
create policy "tasks select" on public.tasks for select to authenticated
  using (assigned_to = auth.uid() or public.is_admin());

drop policy if exists "tasks insert admin" on public.tasks;
create policy "tasks insert admin" on public.tasks for insert to authenticated
  with check (public.is_admin());

drop policy if exists "tasks update" on public.tasks;
create policy "tasks update" on public.tasks for update to authenticated
  using (public.is_admin() or assigned_to = auth.uid())
  with check (
    public.is_admin()
    or (assigned_to = auth.uid() and status in ('Pending','Needs Review'))
  );

drop policy if exists "tasks delete admin" on public.tasks;
create policy "tasks delete admin" on public.tasks for delete to authenticated
  using (public.is_admin());

-- ---------- STORAGE BUCKET ----------
insert into storage.buckets (id, name, public)
values ('task-attachments', 'task-attachments', true)
on conflict (id) do update set public = true;

drop policy if exists "attachments read" on storage.objects;
create policy "attachments read" on storage.objects for select
  using (bucket_id = 'task-attachments');

drop policy if exists "attachments upload" on storage.objects;
create policy "attachments upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'task-attachments');

-- Done. Now run the backend seed:  cd backend && npm install && npm run seed
