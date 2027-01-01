-- Gnosis: email notifications.
-- Run after staff.sql, in Supabase: SQL Editor > New query > paste > Run. Safe to run again.

-- Which emails are on, and where the school's own go. Not in site_settings, which anyone can read.
create table if not exists public.email_settings (
  id         integer primary key default 1 check (id = 1),
  data       jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);
insert into public.email_settings (id) values (1) on conflict (id) do nothing;

-- People who turned off everything except essentials. No row means they get all.
create table if not exists public.email_preferences (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  updates    boolean not null default true
);

-- What was sent, and what failed. Never the text. Rows older than 90 days are deleted each morning.
create table if not exists public.email_log (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  kind      text not null,
  recipient text not null,
  subject   text not null default '',
  status    text not null default 'sending' check (status in ('sending', 'sent', 'failed')),
  error     text not null default '',
  -- Set on emails that must go once only, such as today's reminder for one student.
  once_key  text unique
);
create index if not exists email_log_at on public.email_log (at desc);

alter table public.email_settings    enable row level security;
alter table public.email_preferences enable row level security;
alter table public.email_log         enable row level security;

drop policy if exists "email settings: admin" on public.email_settings;
create policy "email settings: admin" on public.email_settings
  for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "email preferences: own" on public.email_preferences;
create policy "email preferences: own" on public.email_preferences
  for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
drop policy if exists "email log: admin reads" on public.email_log;
create policy "email log: admin reads" on public.email_log
  for select using (public.is_admin());

revoke all on public.email_settings, public.email_preferences, public.email_log from anon, authenticated;
grant select, update on public.email_settings to authenticated;
grant select, insert, update, delete on public.email_preferences to authenticated;
grant select on public.email_log to authenticated;
grant all on public.email_settings, public.email_preferences, public.email_log to service_role;
