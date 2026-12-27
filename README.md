# Gnosis Fundamental Music Academy website

The website for Gnosis Fundamental Music Academy, a music school in Teshie, Accra, Ghana that teaches piano, guitar, bass, drums, saxophone and vocals.

Live site: deployed on Vercel from the `main` branch. Every pull request gets its own preview.

## What's in here

| Path | What it is |
| --- | --- |
| `music-school-app/` | The Next.js app (all the site code lives here) |
| `music-school-app/app/` | Pages: home, about, pricing, contact, registration, `blog/[slug]`, `roadmap/[slug]` |
| `music-school-app/components/` | Page sections (hero, instrument showcase, instructor slider, navbar, footer, ...) and `ui/` primitives from shadcn |
| `music-school-app/lib/` | Site data and helpers: blog posts (`blog.ts`), instrument roadmaps (`roadmap.ts`), form submission (`submitForm.ts`), light/dark theme (`theme.ts`) |
| `music-school-app/public/` | Images and videos served as-is |

## Tech

- Next.js 16 (App Router) with React 19, built with webpack (`next build --webpack`)
- Tailwind CSS v4 and shadcn components
- framer-motion and animejs for animation
- Vercel hosting (the project's Root Directory is `music-school-app`); forms are saved in Supabase and emailed through Brevo

## Run it locally

You need Node.js 20 or newer.

```bash
cd music-school-app
npm install
npm run dev        # http://localhost:3000
```

Other scripts:

```bash
npm run build      # production build (same as Vercel)
npm run start      # serve the production build
npm run lint       # ESLint
```

On Windows, if your username contains `#`, Tailwind needs two small hand-patches in `node_modules` after every install. See [`music-school-app/PATCH_README.md`](music-school-app/PATCH_README.md).

## Common changes

- **Blog posts:** add or edit entries in `music-school-app/lib/blog.ts`. Each post becomes a static page at `/blog/<slug>` at build time.
- **Instrument roadmaps:** edit `music-school-app/lib/roadmap.ts`. Each instrument becomes a static page at `/roadmap/<slug>`.
- **Forms (registration, trial booking, contact, event RSVP):** sent to `app/api/forms`, saved in Supabase, and listed in **Admin > Website forms**. The school also gets an email for each one once the alert settings are in Vercel; see step 5 of [`SETUP.md`](music-school-app/supabase/SETUP.md). New fields on a form are picked up automatically.
- **Images:** put them in `music-school-app/public/` and show them with `next/image`. Keep photos at most about 1920 px on the long side and save them as JPEG (quality around 80) so pages stay fast; Vercel resizes and converts them to WebP/AVIF for each visitor.
- **Light and dark mode:** colours live in `music-school-app/app/globals.css`. Add a new colour to both `:root` and `.dark`.

## Student and admin portal

`/portal` (students) and `/admin` (staff) use Supabase for logins and the
database. They are off until the Supabase keys are set in Vercel; see
[`music-school-app/supabase/SETUP.md`](music-school-app/supabase/SETUP.md).
Code lives in `app/portal`, `app/admin`, `app/auth`, `components/portal`,
`lib/portal` and `proxy.ts`; the database schema is `supabase/schema.sql`.

## Deploying

Push to a branch and open a pull request: Vercel posts a preview link on it. Merging to `main` deploys the live site.
