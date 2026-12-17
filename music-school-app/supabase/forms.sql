-- Website form submissions (registration, trial booking, contact, event RSVP,
-- payment), saved by the site's /api/forms route so admins can read them in
-- Admin > Website forms. Run this once in Supabase SQL Editor after schema.sql.
-- Safe to run again.

create table if not exists public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  form_name text not null check (form_name in ('registration', 'trial-booking', 'contact', 'event-rsvp', 'payment')),
  data jsonb not null default '{}'::jsonb,
  status text not null default 'new' check (status in ('new', 'handled')),
  created_at timestamptz not null default now()
);

create index if not exists form_submissions_created_idx on public.form_submissions (created_at desc);

alter table public.form_submissions enable row level security;

-- Only admins can read and manage submissions. Visitors never read this table;
-- the website inserts with the server-only service key, so no insert policy.
drop policy if exists "admins read forms" on public.form_submissions;
create policy "admins read forms" on public.form_submissions
  for select using (public.is_admin());

drop policy if exists "admins update forms" on public.form_submissions;
create policy "admins update forms" on public.form_submissions
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete forms" on public.form_submissions;
create policy "admins delete forms" on public.form_submissions
  for delete using (public.is_admin());

-- Table access (Supabase usually grants this by default; stated here to be sure).
grant select, update, delete on public.form_submissions to authenticated;
grant all on public.form_submissions to service_role;
