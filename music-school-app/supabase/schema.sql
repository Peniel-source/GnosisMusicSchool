-- Gnosis student + admin portal: database schema.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Then run instructors.sql, forms.sql and staff.sql, in that order.
-- It is safe to run again (it only creates what is missing).

-- ── Profiles: one row per login (student or admin) ─────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null default '',
  phone       text not null default '',
  role        text not null default 'student' check (role in ('student', 'admin')),
  -- Roadmap slugs the student is learning, e.g. {piano, vocals}
  instruments text[] not null default '{}',
  instructor  text not null default '',  -- instructor slug from lib/instructors.ts
  notes       text not null default '',  -- admin-only notes
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Every new auth user gets a profile (role = student). Admins create users
-- from the admin portal, which fills in name/instrument via user metadata.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone, instruments, instructor)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(
      array(select jsonb_array_elements_text(new.raw_user_meta_data -> 'instruments')),
      '{}'
    ),
    coalesce(new.raw_user_meta_data ->> 'instructor', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- True when the signed-in user is an admin whose login isn't paused. security definer so it can read
-- profiles without tripping the policies below.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and active);
$$;

-- ── Roadmap progress: one row per milestone a student has completed ────────
create table if not exists public.milestone_progress (
  student_id    uuid not null references public.profiles (id) on delete cascade,
  instrument    text not null,           -- roadmap slug, e.g. piano
  milestone_key text not null,           -- "<phase number>:<milestone title>"
  completed_at  timestamptz not null default now(),
  marked_by     uuid references public.profiles (id) on delete set null,
  primary key (student_id, instrument, milestone_key)
);

-- ── Practice log ──────────────────────────────────────────────────────────
create table if not exists public.practice_logs (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.profiles (id) on delete cascade,
  practiced_on date not null default current_date,
  minutes     integer not null check (minutes > 0 and minutes <= 600),
  instrument  text not null default '',
  notes       text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists practice_logs_student_idx on public.practice_logs (student_id, practiced_on desc);

-- ── Lessons + attendance ──────────────────────────────────────────────────
create table if not exists public.lessons (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.profiles (id) on delete cascade,
  starts_at   timestamptz not null,
  instrument  text not null default '',
  instructor  text not null default '',
  location    text not null default 'Studio' check (location in ('Studio', 'Home', 'Online')),
  status      text not null default 'scheduled'
              check (status in ('scheduled', 'attended', 'absent', 'cancelled')),
  notes       text not null default '',   -- visible to the student
  created_at  timestamptz not null default now()
);
create index if not exists lessons_student_idx on public.lessons (student_id, starts_at desc);
create index if not exists lessons_time_idx on public.lessons (starts_at);

-- ── Announcements (shown to every student) ────────────────────────────────
create table if not exists public.announcements (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  body        text not null default '',
  created_at  timestamptz not null default now(),
  created_by  uuid references public.profiles (id) on delete set null
);

-- ── Row level security: students see only their own rows, admins see all ──
alter table public.profiles           enable row level security;
alter table public.milestone_progress enable row level security;
alter table public.practice_logs      enable row level security;
alter table public.lessons            enable row level security;
alter table public.announcements      enable row level security;

drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles: admin writes" on public.profiles;
create policy "profiles: admin writes" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "progress: read own or admin" on public.milestone_progress;
create policy "progress: read own or admin" on public.milestone_progress
  for select using (student_id = auth.uid() or public.is_admin());
drop policy if exists "progress: student ticks own" on public.milestone_progress;
create policy "progress: student ticks own" on public.milestone_progress
  for insert with check (student_id = auth.uid() or public.is_admin());
drop policy if exists "progress: student unticks own" on public.milestone_progress;
create policy "progress: student unticks own" on public.milestone_progress
  for delete using (student_id = auth.uid() or public.is_admin());

drop policy if exists "practice: own or admin" on public.practice_logs;
create policy "practice: own or admin" on public.practice_logs
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid() or public.is_admin());

drop policy if exists "lessons: read own or admin" on public.lessons;
create policy "lessons: read own or admin" on public.lessons
  for select using (student_id = auth.uid() or public.is_admin());
drop policy if exists "lessons: admin writes" on public.lessons;
create policy "lessons: admin writes" on public.lessons
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "announcements: signed-in read" on public.announcements;
create policy "announcements: signed-in read" on public.announcements
  for select using (auth.uid() is not null);
drop policy if exists "announcements: admin writes" on public.announcements;
create policy "announcements: admin writes" on public.announcements
  for all using (public.is_admin()) with check (public.is_admin());

-- ── Make yourself an admin ────────────────────────────────────────────────
-- 1. Supabase > Authentication > Users > Add user > Create new user
--    (your email, tick "Auto Confirm User").
-- 2. Run this with your email:
--    update public.profiles set role = 'admin' where email = 'you@example.com';
