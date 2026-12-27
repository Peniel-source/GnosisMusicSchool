# Turning on the student + admin portal

The portal (`/portal` for students, `/admin` for staff) stays off and shows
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

## 2. Set up sign-in emails
1. **Authentication > Sign In / Providers**: make sure **Email** is on, and
   turn **off** "Allow new users to sign up" (only students you add can log in).
2. **Authentication > URL Configuration**:
   - Site URL: your live site, e.g. `https://gnosismusicacademy.com`
   - Redirect URLs: add `https://<your-site>/**`, plus
     `https://*-<your-vercel-account>.vercel.app/**` so previews of pull
     requests can sign in too (and `http://localhost:3000/**` for local testing).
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

## 3. Add the keys to Vercel
In Supabase **Project Settings > API** (or **API Keys**), copy these into
your Vercel project under **Settings > Environment Variables** (Production,
and Preview too if you want the portal to work in previews):

| Vercel variable | Supabase value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL (`https://xxxx.supabase.co`, also shown under **Connect > Framework**) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` / secret key (never share this one) |

Then **Deployments**, open the **...** menu on the newest one, and choose
**Redeploy**. New settings only work after a redeploy.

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
   in `/admin`. From there you can add students and other admins.

## 5. Email the school about new forms
Every website form is saved in **Admin > Website forms**. To also get an email
for each one, using Brevo (https://www.brevo.com, free tier):

1. In Brevo, **Settings > Senders, Domains & Dedicated IPs > Senders**: check
   that the address the emails should come from is listed and verified.
2. In Brevo, **Settings > SMTP & API > API Keys**: create a key and copy it.
   This is not the SMTP key used for the sign-in emails.
3. In Brevo, **Settings > Security > Authorized IPs**: if blocking is on for
   API keys, click **Deactivate for API**. Vercel sends from changing
   addresses, so Brevo would otherwise block some of the alerts.
4. In Vercel, **Settings > Environment Variables**, add these for
   **Production** only (so previews don't email the school):

   | Vercel variable | Value |
   | --- | --- |
   | `BREVO_API_KEY` | the key from step 2 (never share this one) |
   | `FORM_ALERT_TO` | who gets the alerts; separate several with commas |
   | `FORM_ALERT_FROM` | the verified sender from step 1 |

5. Redeploy, then send yourself a test through the Contact page.

If an email fails, the form is still saved. The reason is in Vercel under
**Logs** (search for "Form alert"), and Brevo lists every email it sent under
**Transactional > Logs**.

## How students get in
Add the student in **Admin > Students** (or from a registration under
**Website forms > Add as student**). Then tell them to open
`/portal/login` and enter that email. There are no passwords.
