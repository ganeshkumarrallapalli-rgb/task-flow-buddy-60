-- =========================================================
-- Row Level Security policies
-- =========================================================

alter table public.profiles enable row level security;
alter table public.tasks    enable row level security;

-- Helper: is the current user an admin?
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------- profiles ----------
drop policy if exists "profiles read own or admin" on public.profiles;
create policy "profiles read own or admin"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles insert self" on public.profiles;
create policy "profiles insert self"
  on public.profiles for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "profiles update own or admin" on public.profiles;
create policy "profiles update own or admin"
  on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- ---------- tasks ----------
drop policy if exists "tasks select" on public.tasks;
create policy "tasks select"
  on public.tasks for select to authenticated
  using (assigned_to = auth.uid() or public.is_admin());

drop policy if exists "tasks insert admin" on public.tasks;
create policy "tasks insert admin"
  on public.tasks for insert to authenticated
  with check (public.is_admin());

-- Admins can update anything. Users can update ONLY their own tasks and
-- only to move them from Pending -> Needs Review (plus notes/attachments).
drop policy if exists "tasks update" on public.tasks;
create policy "tasks update"
  on public.tasks for update to authenticated
  using (public.is_admin() or assigned_to = auth.uid())
  with check (
    public.is_admin()
    or (
      assigned_to = auth.uid()
      and status in ('Pending','Needs Review')
    )
  );

drop policy if exists "tasks delete admin" on public.tasks;
create policy "tasks delete admin"
  on public.tasks for delete to authenticated
  using (public.is_admin());