# Turning on the portals

The portals (`/portal` for students, `/teach` for instructors, `/admin` for super admins) stays off and shows
"coming soon" until these steps are done. It takes about 10 minutes.

## 1. Create the Supabase project (free)
1. Go to https://supabase.com, sign up, and click **New project**.
   Pick a region close to Ghana (e.g. *West EU (Ireland)* or *Central EU (Frankfurt)*).
2. When it's ready, open **SQL Editor > New query**, paste everything from
   [`schema.sql`](./schema.sql), and click **Run**.
3. Open another new query, paste everything from
   [`instructors.sql`](./instructors.sql), and click **Run**. This copies the
   current instructors into the database and creates the photo storage, so you
   can edit them in **Admin > Instructors**.
4. One more new query with everything from [`forms.sql`](./forms.sql), then
   **Run**. Website forms (registrations, trial bookings, contact messages,
   RSVPs) are then saved there and listed in **Admin > Website forms**.
5. One last query with everything from [`staff.sql`](./staff.sql), then
   **Run**. This adds instructor logins, private notes, settings and the
   activity list.

### Updating a database that is already in use
Run `schema.sql` again, then `staff.sql`, **before** putting the new website
code live. Both can be run more than once. Students, lessons and progress stay
as they are. `staff.sql` moves the old private notes into a table students
can't read, and links each student to the instructor they already had.

## 2. Set up sign-in emails
1. **Authentication > Sign In / Providers**: make sure **Email** is on, and
   turn **off** "Allow new users to sign up" (only students you add can log in).
2. **Authentication > URL Configuration**:
   - Site URL: your live site, e.g. `https://gnosismusicacademy.com`
   - Redirect URLs: add `https://<your-site>/**`, plus
     `https://*--<your-netlify-site>.netlify.app/**` so Deploy Previews can
     sign in too (and `http://localhost:3000/**` for local testing).
3. **Authentication > Emails > Magic Link** (only possible once custom SMTP is
   set up, see 4; until then the default email works, but students must open
   the link in the same browser where they asked for it): replace the message
   with the text below. It gives students both a link that works on any phone
   and a 6-digit code they can type instead.
   ```html
   <h2>Sign in to Gnosis</h2>
   <p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email&next=/portal">Tap here to sign in</a></p>
   <p>Or enter this code on the sign-in page: <strong>{{ .Token }}</strong></p>
   ```
4. Supabase's built-in email sender is limited to a few emails an hour. For
   real use, add an SMTP provider under **Project Settings > Authentication > SMTP**
   (e.g. Resend or Brevo, both have free tiers).

## 3. Add the keys to Netlify
In Supabase **Project Settings > API** (or **API Keys**), copy these into
Netlify **Site configuration > Environment variables** (choose "Same value for
all deploy contexts", or fill both Production and Deploy Previews; tick
"Contains secret values" only for the secret key):

| Netlify variable | Supabase value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL (`https://xxxx.supabase.co`, also shown under **Connect > Framework**) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` / secret key (never share this one) |

Then **Deploys > Trigger deploy**. Each production deploy uses Netlify
credits (15 each on the free plan); Deploy Previews of pull requests are a
cheaper way to test.

## 4. Make yourself an admin
1. Supabase **Authentication > Users > Add user > Create new user**: your
   email, any password (it's never used, sign-in is by email link), tick
   **Auto Confirm User**.
2. In the SQL Editor run (with your email):
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
   "No rows returned" is normal. Check it with
   `select email, role from public.profiles;`
3. Go to `https://<your-site>/portal/login`, enter your email, and you'll land
   in `/admin`. From there you can add students, instructors and other super admins.
4. Open **Access** and invite a second super admin, so the school isn't locked
   out if one email stops working. The last super admin can't be removed.

## Who can do what
| | Super admin (`/admin`) | Instructor (`/teach`) | Student (`/portal`) |
| --- | --- | --- | --- |
| Students | All: add, edit, delete | Only the ones they teach | Themselves |
| Lessons and attendance | All | Their own lessons | See their own |
| Private notes | All, and can mark some office only | On their students, not office-only ones | Never |
| Messages | To everyone | To their own students | Read |
| Public instructor profile | Edit and approve | Suggest changes | |
| Fees, website forms, access, settings, activity | Yes | No | No |

The database enforces these rules, not just the pages. `npm run test:rules` checks them.

## How instructors get in
Add the instructor under **Instructors**, then invite them under **Access** with
their email. They sign in at `/portal/login` like everyone else. Give them
students on each student's page, one instructor per instrument. If they leave,
hand their students to someone else and pause their login, both under **Access**.

## How students get in
Add the student in **Admin > Students** (or from a registration under
**Website forms > Add as student**). Then tell them to open
`/portal/login` and enter that email. There are no passwords.
