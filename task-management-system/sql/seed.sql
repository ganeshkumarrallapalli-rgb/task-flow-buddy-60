-- Optional: seed sample tasks manually.
-- Prefer running `npm run seed` in the backend (it also creates the auth users).
-- This file assumes the demo profiles already exist.

insert into public.tasks (title, description, reference_link, notes, deadline, status, priority, assigned_to, assigned_by)
select 'Complete HTML Portfolio',
       'Build a personal portfolio page using semantic HTML.',
       'https://developer.mozilla.org/en-US/docs/Web/HTML',
       'Focus on accessibility and clean structure.',
       current_date + 5, 'Pending', 'Medium',
       (select id from public.profiles where email='alice@taskmanager.com'),
       (select id from public.profiles where email='admin1@taskmanager.com')
where exists (select 1 from public.profiles where email='alice@taskmanager.com');