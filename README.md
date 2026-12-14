# Gnosis Fundamental Music Academy website

The website for Gnosis Fundamental Music Academy, a music school in Teshie, Accra, Ghana that teaches piano, guitar, bass, drums, saxophone and vocals.

Live site: deployed on Netlify from the `main` branch. Every pull request gets its own deploy preview.

## What's in here

| Path | What it is |
| --- | --- |
| `music-school-app/` | The Next.js app (all the site code lives here) |
| `music-school-app/app/` | Pages: home, about, pricing, contact, registration, `book`, `events`, `pay`, `blog/[slug]`, `roadmap/[slug]`; payment API routes in `app/api/payments/` |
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

## Online payments (Paystack)

Students can pay the monthly fees (GH₵450 / GH₵700) and the GH₵50 intro lesson at `/pay` with MTN MoMo, Telecel Cash, AirtelTigo Money or a card. Paystack runs the checkout; the site never sees PINs or card numbers.

How it works:

1. `/pay` posts to `app/api/payments/initialize`, which takes the amount from `lib/payments.ts` (never from the browser) and asks Paystack for a checkout link.
2. After paying, Paystack sends the visitor to `/pay/callback`, which asks `app/api/payments/verify` to check the payment with Paystack. It only shows "Payment received" if Paystack says success and the amount matches.
3. Paystack also calls `app/api/payments/webhook` (signature-checked). Each confirmed payment is saved as a **payment** submission in Netlify Forms, so the school gets an email and a list.

To change a fee, edit `lib/payments.ts` and the Pricing page.

**Switched off by default.** Without `PAYSTACK_SECRET_KEY`, `/pay` shows a "pay at the studio or call us" message and the API returns 503.

### Setting up Paystack

1. Create an account at [dashboard.paystack.com/#/signup](https://dashboard.paystack.com/#/signup), country **Ghana**. New accounts start in **test mode**, which is all you need to try it.
2. In Paystack, open **Settings → API Keys & Webhooks** and copy the **Test Secret Key** (`sk_test_...`).
3. In Netlify, open **Site configuration → Environment variables → Add a variable**: key `PAYSTACK_SECRET_KEY`, value the secret key, all scopes. Then **Deploys → Trigger deploy → Deploy site** so the new value is picked up.
4. Back in Paystack **Settings → API Keys & Webhooks**, set **Test Webhook URL** to `https://<your-site>/api/payments/webhook`. Leave Callback URL empty (the site sends its own).
5. In Netlify **Forms**, turn on email notifications for the **payment** form.
6. Visit `/pay`, choose a plan and pay with Paystack's test Mobile Money number or test card (shown in the [Paystack test payments docs](https://paystack.com/docs/payments/test-payments/)). The page shows a yellow "Test mode" banner while a test key is in use.
7. To take real money: finish **Activate business** in Paystack (business details, ID such as a Ghana Card, and the bank or MoMo account Paystack pays out to). Then replace the Netlify variable with the **Live Secret Key** (`sk_live_...`), set the **Live Webhook URL** to the same address, and redeploy.

For local testing, copy `music-school-app/.env.example` to `.env.local` and add a test key.

## Deploying

Push to a branch and open a pull request: Netlify posts a deploy preview link on it. Merging to `main` deploys the live site.
