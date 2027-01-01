-- Instructor logins, an instructor for each instrument, private notes, site
-- settings and the activity log. Run AFTER schema.sql, instructors.sql and
-- forms.sql: Supabase > SQL Editor > New query > paste > Run.
-- Safe to run again.
--
-- Who can do what (enforced here, whatever the website shows):
--   admin       the super admin: everything
--   instructor  only the students assigned to them, and their own lessons
--   student     only their own studio

-- ── Roles ─────────────────────────────────────────────────────────────────
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('student', 'instructor', 'admin'));
-- For an instructor's login: which instructor on the website they are.
alter table public.profiles add column if not exists teaches_as text references public.instructors (slug) on update cascade on delete set null;
create unique index if not exists profiles_teaches_as_idx on public.profiles (teaches_as) where teaches_as is not null;

-- The instructor the signed-in person is, or null. Paused logins are nobody.
create or replace function public.my_instructor()
returns text language sql stable security definer set search_path = public as $$
  select teaches_as from public.profiles where id = auth.uid() and role = 'instructor' and active;
$$;

-- ── Who teaches whom, per instrument ──────────────────────────────────────
create table if not exists public.student_instructors (
  student_id uuid not null references public.profiles (id) on delete cascade,
  instrument text not null,  -- roadmap slug, e.g. piano
  instructor text not null references public.instructors (slug) on update cascade on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, instrument)
);
create index if not exists student_instructors_instructor_idx on public.student_instructors (instructor);

create or replace function public.teaches(student uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.student_instructors where student_id = student and instructor = public.my_instructor());
$$;
create or replace function public.teaches(student uuid, on_instrument text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.student_instructors where student_id = student and instrument = on_instrument and instructor = public.my_instructor());
$$;

-- ── Private notes: students can never read these ──────────────────────────
create table if not exists public.student_notes (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.profiles (id) on delete cascade,
  author_id   uuid references public.profiles (id) on delete set null,
  author_name text not null default '',
  body        text not null check (length(body) between 1 and 4000),
  office_only boolean not null default false,  -- true: the super admin only
  created_at  timestamptz not null default now()
);
create index if not exists student_notes_student_idx on public.student_notes (student_id, created_at desc);

-- ── Announcements can be for one instructor's students (empty = everyone) ─
alter table public.announcements add column if not exists instructor text references public.instructors (slug) on update cascade on delete cascade;

-- ── Hours an instructor is free to teach, each week ───────────────────────
create table if not exists public.availability (
  id         uuid primary key default gen_random_uuid(),
  instructor text not null references public.instructors (slug) on update cascade on delete cascade,
  weekday    integer not null check (weekday between 0 and 6),  -- 0 is Sunday
  starts     integer not null check (starts between 0 and 1425), -- minutes after midnight
  ends       integer not null check (ends between 15 and 1440),
  check (ends > starts),
  unique (instructor, weekday, starts)
);

-- ── Changes an instructor suggests to their public profile ────────────────
create table if not exists public.instructor_edits (
  instructor   text primary key references public.instructors (slug) on update cascade on delete cascade,
  changes      jsonb not null check (jsonb_typeof(changes) = 'object'),
  submitted_at timestamptz not null default now(),
  declined     text  -- the school's reply when it said no; null while waiting
);

-- ── Settings shown on the public site: one row ────────────────────────────
create table if not exists public.site_settings (
  id         integer primary key default 1 check (id = 1),
  data       jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (1) on conflict (id) do nothing;

-- A switch is on unless the super admin has turned it off.
create or replace function public.switched_on(switch text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select data -> switch from public.site_settings where id = 1), 'true'::jsonb) <> 'false'::jsonb;
$$;

-- ── Activity: who changed what. Written by the database, never edited ─────
create table if not exists public.activity (
  id         bigint generated always as identity primary key,
  at         timestamptz not null default now(),
  actor_id   uuid,
  actor_name text not null default '',
  actor_role text not null default '',
  subject    text not null,             -- the table, e.g. lessons
  verb       text not null,             -- added, changed or removed
  about      text not null default '',  -- who or what, by name
  student_id uuid,
  detail     jsonb not null default '{}'
);
create index if not exists activity_at_idx on public.activity (at desc);

-- ── Move over what the old columns held ───────────────────────────────────
-- Students could read their own profiles.notes, so notes move out and the old
-- column is emptied. Each student's one instructor becomes their instructor on
-- every instrument that instructor teaches (or all of them, if none match).
insert into public.student_notes (student_id, body, office_only)
  select id, left(notes, 4000), true from public.profiles where notes <> '';
update public.profiles set notes = '' where notes <> '';

insert into public.student_instructors (student_id, instrument, instructor)
  select p.id, s.instrument, i.slug
  from public.profiles p
  join public.instructors i on i.slug = p.instructor
  cross join lateral unnest(p.instruments) as s (instrument)
  where p.role = 'student' and (s.instrument = any (i.roadmaps) or not (p.instruments && i.roadmaps))
  on conflict do nothing;
update public.profiles set instructor = '' where instructor <> '';

-- ── Access rules ──────────────────────────────────────────────────────────
alter table public.student_instructors enable row level security;
alter table public.student_notes       enable row level security;
alter table public.availability        enable row level security;
alter table public.instructor_edits    enable row level security;
alter table public.site_settings       enable row level security;
alter table public.activity            enable row level security;

drop policy if exists "profiles: instructor reads own students" on public.profiles;
create policy "profiles: instructor reads own students" on public.profiles
  for select using (public.teaches(id));

drop policy if exists "student_instructors: read" on public.student_instructors;
create policy "student_instructors: read" on public.student_instructors
  for select using (student_id = auth.uid() or public.is_admin() or public.teaches(student_id));
drop policy if exists "student_instructors: admin writes" on public.student_instructors;
create policy "student_instructors: admin writes" on public.student_instructors
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "progress: instructor reads" on public.milestone_progress;
create policy "progress: instructor reads" on public.milestone_progress
  for select using (public.teaches(student_id));
drop policy if exists "progress: instructor ticks" on public.milestone_progress;
create policy "progress: instructor ticks" on public.milestone_progress
  for insert with check (public.teaches(student_id, instrument));
drop policy if exists "progress: instructor unticks" on public.milestone_progress;
create policy "progress: instructor unticks" on public.milestone_progress
  for delete using (public.teaches(student_id, instrument));
-- "Restrictive" rules narrow the ones in schema.sql instead of adding to them.
drop policy if exists "progress: students tick only when allowed" on public.milestone_progress;
create policy "progress: students tick only when allowed" on public.milestone_progress as restrictive
  for insert with check (student_id <> auth.uid() or public.switched_on('studentsCanTick'));
drop policy if exists "progress: students untick only when allowed" on public.milestone_progress;
create policy "progress: students untick only when allowed" on public.milestone_progress as restrictive
  for delete using (student_id <> auth.uid() or public.switched_on('studentsCanTick'));

drop policy if exists "practice: instructor reads" on public.practice_logs;
create policy "practice: instructor reads" on public.practice_logs
  for select using (public.teaches(student_id));

drop policy if exists "lessons: instructor reads" on public.lessons;
create policy "lessons: instructor reads" on public.lessons
  for select using (instructor = public.my_instructor() or public.teaches(student_id));
drop policy if exists "lessons: instructor books" on public.lessons;
create policy "lessons: instructor books" on public.lessons
  for insert with check (instructor = public.my_instructor() and public.teaches(student_id, instrument) and public.switched_on('instructorsCanBook'));
drop policy if exists "lessons: instructor updates own" on public.lessons;
create policy "lessons: instructor updates own" on public.lessons
  for update using (instructor = public.my_instructor()) with check (instructor = public.my_instructor());
drop policy if exists "lessons: instructor removes upcoming" on public.lessons;
create policy "lessons: instructor removes upcoming" on public.lessons
  for delete using (instructor = public.my_instructor() and status = 'scheduled' and starts_at > now() and public.switched_on('instructorsCanBook'));

drop policy if exists "notes: admin" on public.student_notes;
create policy "notes: admin" on public.student_notes
  for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "notes: instructor reads" on public.student_notes;
create policy "notes: instructor reads" on public.student_notes
  for select using (not office_only and public.teaches(student_id));
drop policy if exists "notes: instructor writes" on public.student_notes;
create policy "notes: instructor writes" on public.student_notes
  for insert with check (not office_only and author_id = auth.uid() and public.teaches(student_id));
drop policy if exists "notes: instructor removes own" on public.student_notes;
create policy "notes: instructor removes own" on public.student_notes
  for delete using (not office_only and author_id = auth.uid() and public.teaches(student_id));

drop policy if exists "announcements: only those addressed" on public.announcements;
create policy "announcements: only those addressed" on public.announcements as restrictive
  for select using (
    instructor is null or public.is_admin() or instructor = public.my_instructor()
    or exists (select 1 from public.student_instructors s where s.student_id = auth.uid() and s.instructor = announcements.instructor)
  );
drop policy if exists "announcements: instructor posts" on public.announcements;
create policy "announcements: instructor posts" on public.announcements
  for insert with check (instructor = public.my_instructor() and created_by = auth.uid());
drop policy if exists "announcements: instructor removes own" on public.announcements;
create policy "announcements: instructor removes own" on public.announcements
  for delete using (instructor = public.my_instructor() and created_by = auth.uid());

drop policy if exists "availability: own or admin" on public.availability;
create policy "availability: own or admin" on public.availability
  for all using (instructor = public.my_instructor() or public.is_admin())
  with check (instructor = public.my_instructor() or public.is_admin());

drop policy if exists "instructor_edits: own or admin" on public.instructor_edits;
create policy "instructor_edits: own or admin" on public.instructor_edits
  for all using (instructor = public.my_instructor() or public.is_admin())
  with check (instructor = public.my_instructor() or public.is_admin());
drop policy if exists "instructors: reads own while hidden" on public.instructors;
create policy "instructors: reads own while hidden" on public.instructors
  for select using (slug = public.my_instructor());

drop policy if exists "settings: public read" on public.site_settings;
create policy "settings: public read" on public.site_settings for select using (true);
drop policy if exists "settings: admin writes" on public.site_settings;
create policy "settings: admin writes" on public.site_settings
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "activity: admin reads" on public.activity;
create policy "activity: admin reads" on public.activity for select using (public.is_admin());

-- An instructor may upload photos into the folder named after them.
drop policy if exists "instructor photos: own folder" on storage.objects;
create policy "instructor photos: own folder" on storage.objects
  for insert to authenticated with check (bucket_id = 'instructor-photos' and split_part(name, '/', 1) = public.my_instructor());

-- Table access (Supabase usually grants this by default; stated here to be sure).
grant select, insert, update, delete on public.student_instructors, public.student_notes, public.availability, public.instructor_edits, public.site_settings to authenticated;
grant select on public.site_settings to anon;
grant all on public.student_instructors, public.student_notes, public.availability, public.instructor_edits, public.site_settings to service_role;
-- Nobody writes to the log directly, not even the super admin.
revoke all on public.activity from anon, authenticated, service_role;
grant select on public.activity to authenticated, service_role;

-- ── Guards ────────────────────────────────────────────────────────────────
-- An instructor can move, mark or annotate a lesson, not turn it into another.
create or replace function public.guard_lesson()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.my_instructor() is not null and (new.student_id, new.instrument, new.instructor, new.created_at) is distinct from (old.student_id, old.instrument, old.instructor, old.created_at) then
    raise exception 'Only the school can change who a lesson is for.' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_lesson on public.lessons;
create trigger guard_lesson before update on public.lessons for each row execute function public.guard_lesson();

-- Notes are always signed by whoever is signed in.
create or replace function public.sign_note()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    new.author_id := auth.uid();
    select coalesce(nullif(full_name, ''), email) into new.author_name from public.profiles where id = auth.uid();
  end if;
  return new;
end;
$$;
drop trigger if exists sign_note on public.student_notes;
create trigger sign_note before insert on public.student_notes for each row execute function public.sign_note();

-- The school can never lock itself out.
create or replace function public.guard_last_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.role = 'admin' and old.active and (tg_op = 'DELETE' or new.role <> 'admin' or not new.active) then
    perform pg_advisory_xact_lock(7310);
    if not exists (select 1 from public.profiles where role = 'admin' and active and id <> old.id) then
      raise exception 'This is the only super admin. Add another one first.' using errcode = '23514';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
drop trigger if exists guard_last_admin on public.profiles;
create trigger guard_last_admin before update or delete on public.profiles for each row execute function public.guard_last_admin();

-- ── Writing the log ───────────────────────────────────────────────────────
-- Logs what staff change. What students do in their own studio is not logged,
-- and neither is the text of private notes.
create or replace function public.log_activity()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  was jsonb := case when tg_op = 'INSERT' then '{}' else to_jsonb(old) end;
  now_ jsonb := case when tg_op = 'DELETE' then '{}' else to_jsonb(new) end;
  r jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  who uuid := auth.uid();
  me public.profiles;
  fields text[];
  sid uuid;
  named text;
  extra jsonb := '{}';
begin
  -- New logins are made by the server, which notes who asked.
  if who is null and tg_table_name = 'profiles' and tg_op = 'INSERT' then
    select nullif(raw_user_meta_data ->> 'added_by', '')::uuid into who from auth.users where id = (r ->> 'id')::uuid;
  end if;
  if who is null then return null; end if;
  select * into me from public.profiles where id = who;
  if me.role is null or me.role = 'student' then return null; end if;

  if tg_op = 'UPDATE' then
    select array_agg(key order by key) into fields from jsonb_each(now_) where value is distinct from was -> key and key not in ('updated_at', 'submitted_at');
    if fields is null then return null; end if;
    extra := jsonb_build_object('fields', fields);
  end if;

  sid := case when tg_table_name = 'profiles' then (r ->> 'id')::uuid else (r ->> 'student_id')::uuid end;
  if sid is not null then select coalesce(nullif(full_name, ''), email) into named from public.profiles where id = sid; end if;
  named := coalesce(named, nullif(r ->> 'full_name', ''), r ->> 'title', r ->> 'name', '');
  if tg_table_name in ('instructor_edits', 'availability') then
    select name into named from public.instructors where slug = r ->> 'instructor';
  end if;
  extra := extra || jsonb_strip_nulls(case tg_table_name
    when 'lessons' then jsonb_build_object('starts_at', r -> 'starts_at', 'instrument', r -> 'instrument', 'status', r -> 'status')
    when 'student_instructors' then jsonb_build_object('instrument', r -> 'instrument', 'instructor', (select name from public.instructors where slug = r ->> 'instructor'))
    when 'milestone_progress' then jsonb_build_object('instrument', r -> 'instrument', 'milestone', r -> 'milestone_key')
    when 'profiles' then jsonb_build_object('role', r -> 'role', 'active', r -> 'active')
    when 'form_submissions' then jsonb_build_object('form', r -> 'form_name', 'status', r -> 'status')
    else '{}'::jsonb end);

  insert into public.activity (actor_id, actor_name, actor_role, subject, verb, about, student_id, detail)
  values (who, coalesce(nullif(me.full_name, ''), me.email), me.role, tg_table_name,
    case tg_op when 'INSERT' then 'added' when 'UPDATE' then 'changed' else 'removed' end,
    coalesce(named, ''), case when tg_table_name = 'profiles' and r ->> 'role' <> 'student' then null else sid end, extra);
  return null;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles', 'student_instructors', 'student_notes', 'milestone_progress', 'lessons', 'announcements', 'availability', 'instructors', 'instructor_edits', 'site_settings', 'form_submissions'] loop
    execute format('drop trigger if exists log_activity on public.%I', t);
    execute format('create trigger log_activity after insert or update or delete on public.%I for each row execute function public.log_activity()', t);
  end loop;
end $$;
