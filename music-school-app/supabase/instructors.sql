-- Instructors, editable from the admin portal (Admin > Instructors).
-- Run AFTER schema.sql: Supabase > SQL Editor > New query > paste > Run.
-- Safe to run again: it never overwrites instructors you have edited.
--
-- Until this table has rows (or while the portal keys aren't set), the website
-- uses the built-in list in lib/instructors.ts.

create table if not exists public.instructors (
  slug           text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name           text not null,
  short_name     text not null default '',
  role           text not null default '',
  instrument     text not null default '',        -- display label, e.g. "Piano & Voicing"
  teaches        text[] not null default '{}',     -- bookable instruments, e.g. {Piano,Vocals}
  roadmaps       text[] not null default '{}',     -- roadmap slugs, e.g. {piano,voicing}
  image          text not null default '/instructor-photo-coming.jpeg',
  image_position text not null default '50% 25%',  -- focus point for cropping the portrait
  card_image     text not null default '',         -- About page photo ('' = use image)
  bio            text not null default '',
  tags           text[] not null default '{}',
  sort_order     integer not null default 100,
  visible        boolean not null default true,
  updated_at     timestamptz not null default now()
);

alter table public.instructors enable row level security;

drop policy if exists "instructors: public read" on public.instructors;
create policy "instructors: public read" on public.instructors
  for select using (visible or public.is_admin());
drop policy if exists "instructors: admin writes" on public.instructors;
create policy "instructors: admin writes" on public.instructors
  for all using (public.is_admin()) with check (public.is_admin());

-- Photo storage: anyone can view, only admins can upload or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('instructor-photos', 'instructor-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "instructor photos: admin upload" on storage.objects;
create policy "instructor photos: admin upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'instructor-photos' and public.is_admin());
drop policy if exists "instructor photos: admin update" on storage.objects;
create policy "instructor photos: admin update" on storage.objects
  for update to authenticated using (bucket_id = 'instructor-photos' and public.is_admin());
drop policy if exists "instructor photos: admin delete" on storage.objects;
create policy "instructor photos: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'instructor-photos' and public.is_admin());

-- Start from the instructors currently on the website.
insert into public.instructors
  (slug, name, short_name, role, instrument, teaches, roadmaps, image, image_position, card_image, bio, tags, sort_order)
values
  ('elisha-opoku-adams', 'Dr. Elisha Opoku Adams', 'Dr. Elisha', 'Founder & CEO · Principal Instructor', 'Piano & Voicing', array['Piano', 'Vocals']::text[], array['piano', 'voicing']::text[], '/ceo1-img1.jpeg', '50% 18%', '/ceo2-img.jpeg', 'With over 15 years of live performance and music education experience, Dr. Elisha holds a PhD and ThD from Immanuel Bible Institute & Seminary, Brooklyn USA. He is ABRSM Grade 5 certified and teaches piano from beginner to advanced — preparing students for ABRSM exams with deep expertise in music theory, ear training, harmonization, and timing.', array['ABRSM Grade 5', '15+ Years', 'Piano · Voicing']::text[], 10),
  ('benjamin-camara-williams', 'Mr. Benjamin Bill Camara-Williams', 'Benjamin', 'Bass Guitar & Voicing Instructor', 'Bass Guitar & Voicing', array['Bass Guitar', 'Vocals']::text[], array['bass-guitar', 'voicing']::text[], '/bass4-inst.jpeg', '58% 30%', '/bass-instructor.jpeg', 'Born in Liberia and raised in Ghana''s vibrant musical culture, Benjamin brings over two decades of experience as a Bassist, Music Producer, Songwriter, Music Director, and Studio Engineer. His teaching blends academic precision with musical soul, moving students beyond ''playing by ear'' across Jazz, Pop, Reggae, and traditional styles.', array['20+ Years', 'Bass · Voicing', 'Producer & Songwriter']::text[], 20),
  ('moses-jonathan', 'Mr. Moses Jonathan - M. J.', 'M. J.', 'Lead Guitar Instructor', 'Lead Guitar', array['Guitar']::text[], array['lead-guitar']::text[], '/guitar-instructor.jpeg', '50% 25%', '/guitar-instructor.jpeg', 'Raised in Nigeria with over 10 years as a recording and performing musician, Mr. M.J is a singer, songwriter, and creative collaborator. His experience across gospel, afrobeats, rock, jazz, blues, pop, reggae, and highlife creates a dynamic, supportive learning environment. He believes music is a powerful tool for communicating and connecting cultures.', array['10+ Years', 'Lead Guitar', 'Multi-Genre']::text[], 30),
  ('kojo-branham', 'Mr. Kojo Branham', 'Mr. Branham', 'Drums Instructor', 'Drums', array['Drums']::text[], array['drums']::text[], '/instructor-img2.jpeg', '54% 20%', '/instructor-imgg.jpeg', 'A skilled drummer with deep experience in live performance and music education. Mr. Branham brings dedication and rhythmic mastery to every session, helping students develop coordination, timing, and a strong sense of groove — from complete beginners through to advanced players.', array['Live Performer', 'Drums', 'All Levels']::text[], 40),
  ('mattex-dee', 'Mr. Mattex Dee', 'Mr. Mattex', 'Saxophone Instructor', 'Saxophone', array['Saxophone']::text[], array['saxophone']::text[], '/instructor-photo-coming.jpeg', '50% 25%', '/instructor-photo-coming.jpeg', 'Mr. Mattex Dee is Gnosis''s resident saxophone specialist, bringing passion and technical expertise to every lesson. He guides students through breath control, tone development, and musical expression — covering a range of styles to nurture well-rounded saxophonists.', array['Saxophone', 'Breath & Tone', 'Multi-Style']::text[], 50),
  ('savior-tunyo', 'Mr. Savior Tunyo', 'Mr. Tunyo', 'Voicing Instructor', 'Voicing', array['Vocals']::text[], array['voicing']::text[], '/voice-img.jpeg', '50% 30%', '/voice-img.jpeg', 'A dedicated vocal instructor who helps students discover and develop their natural voice. Mr. Tunyo nurtures confidence, range, and expressiveness in students across all age groups and experience levels.', array['Voicing', 'All Ages', 'Stage Confidence']::text[], 60),
  ('elijah-opoku', 'Mr. Elijah Opoku', 'Mr. Elijah', 'Piano Instructor', 'Piano', array['Piano']::text[], array['piano']::text[], '/piano2-inst.jpeg', '50% 20%', '/piano2-inst.jpeg', 'An experienced piano instructor at Gnosis, dedicated to developing strong foundational technique and musical understanding. His patient, structured approach ensures consistent progress from the very first lesson.', array['Piano', 'Foundational', 'All Levels']::text[], 70),
  ('matthew-odamptten', 'Mr. Matthew Odamptten', 'Mr. Matthew', 'Piano Instructor', 'Piano', array['Piano']::text[], array['piano']::text[], '/piano-inst.jpeg', '61% 40%', '/piano-inst.jpeg', 'Mr. Matthew Odamptten covers scales, theory, repertoire, and sight-reading — helping students at every level grow into confident, well-rounded pianists through an enthusiastic and methodical teaching style.', array['Piano', 'Theory & Repertoire', 'Sight-Reading']::text[], 80)
on conflict (slug) do nothing;
