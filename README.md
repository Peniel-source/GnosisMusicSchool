# Gnosis Fundamental Music Academy website

The website for Gnosis Fundamental Music Academy, a music school in Teshie, Accra, Ghana that teaches piano, guitar, bass, drums, saxophone and vocals.

Live site: deployed on Netlify from the `main` branch. Every pull request gets its own deploy preview.

## What's in here

| Path | What it is |
| --- | --- |
| `music-school-app/` | The Next.js app (all the site code lives here) |
| `music-school-app/app/` | Pages: home, about, pricing, contact, registration, `blog/[slug]`, `roadmap/[slug]` |
| `music-school-app/components/` | Page sections (hero, instrument showcase, instructor slider, navbar, footer, ...) and `ui/` primitives from shadcn |
| `music-school-app/lib/` | Site data and helpers: blog posts (`blog.ts`), instrument roadmaps (`roadmap.ts`), form submission (`submitForm.ts`), light/dark theme (`theme.ts`) |
| `music-school-app/public/` | Images and videos served as-is |
| `netlify.toml` | Tells Netlify to build from `music-school-app/` |

## Tech

- Next.js 16 (App Router) with React 19, built with webpack (`next build --webpack`)
- Tailwind CSS v4 and shadcn components
- framer-motion and animejs for animation
- Netlify hosting with `@netlify/plugin-nextjs`; forms go to Netlify Forms

## Run it locally

You need Node.js 20 or newer.

```bash
cd music-school-app
npm install
npm run dev        # http://localhost:3000
```

Other scripts:

```bash
npm run build      # production build (same as Netlify)
npm run start      # serve the production build
npm run lint       # ESLint
```

On Windows, if your username contains `#`, Tailwind needs two small hand-patches in `node_modules` after every install. See [`music-school-app/PATCH_README.md`](music-school-app/PATCH_README.md).

## Common changes

- **Blog posts:** add or edit entries in `music-school-app/lib/blog.ts`. Each post becomes a static page at `/blog/<slug>` at build time.
- **Instrument roadmaps:** edit `music-school-app/lib/roadmap.ts`. Each instrument becomes a static page at `/roadmap/<slug>`.
- **Forms (registration and contact):** handled by Netlify Forms. Netlify discovers the forms from `music-school-app/public/__forms.html`, so any field you add to a form in the app must also be added there. Submissions show under **Forms** in the Netlify dashboard.
- **Images:** put them in `music-school-app/public/` and show them with `next/image`. Keep photos at most about 1920 px on the long side and save them as JPEG (quality around 80) so pages stay fast; Netlify resizes and converts them to WebP/AVIF for each visitor.
- **Light and dark mode:** colours live in `music-school-app/app/globals.css`. Add a new colour to both `:root` and `.dark`.

## Student, instructor and admin portals

`/portal` (students), `/teach` (instructors) and `/admin` (super admins) use Supabase for logins and the
database. They are off until the Supabase keys are set in Netlify; see
[`music-school-app/supabase/SETUP.md`](music-school-app/supabase/SETUP.md).
Code lives in `app/portal`, `app/teach`, `app/admin`, `app/auth`, `components/portal`,
`lib/portal` and `proxy.ts`; the database is set up by the files in `supabase/`.

## Deploying

Push to a branch and open a pull request: Netlify posts a deploy preview link on it. Merging to `main` deploys the live site.
