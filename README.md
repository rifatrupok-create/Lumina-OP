# Lumina

**An open-source, self-hosted RSS news aggregator with a social-feed experience.**

Lumina turns any collection of RSS/Atom feeds into a fast, modern, social-media-style news site — infinite scroll, breaking-news ticker, trending stories, likes, category chips, dark mode, weather/markets/world-clock widgets — without ads, accounts, or algorithms.

It ships **with no sources included**. You decide what your aggregator reads: add your own feeds, seed the database, and deploy your own personal news site.

## Features

- **Social-feed UI** — card feed with images, infinite scroll on mobile, magazine grid + hero carousel on desktop
- **Breaking ticker** — recent items from sources you mark `reputable`, auto-expiring after 60 minutes
- **Trending** — readers can 👍 stories (one like per IP, hashed for privacy); most-liked stories surface on a Trending tab
- **For You** — follow specific sources, stored locally in the browser (no account, no tracking)
- **Category chips & search** — instant client-side filtering across the whole feed
- **Story pages** — SEO-friendly `/story/[slug]` pages with Open Graph / Twitter Card images generated on the fly
- **Widgets** — weather (Open-Meteo), markets (CoinGecko + optional Alpha Vantage), world clocks
- **Feed health backoff** — failing feeds are automatically retried less often so one dead source never slows the refresh
- **Reader-first** — no ads, no algorithmic ranking, no account required, light/dark themes, reading settings
- **Hardened** — SSRF-guarded fetching (DNS-resolving), rate-limited public APIs, CSP/HSTS headers, timing-safe cron auth

## Stack

Next.js 14 (App Router) · React 18 · TypeScript · Prisma + PostgreSQL · Tailwind CSS

## Quick start

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env
#    → set DATABASE_URL to a PostgreSQL instance
#    → set CRON_SECRET to a strong random value

# 3. Add your feeds
#    Edit lib/sources-expanded.ts — the catalog ships empty.
#    Add any RSS/Atom feeds you have the right to consume.

# 4. Create the schema and seed your sources
npx prisma migrate dev
npx prisma db seed

# 5. Run
npm run dev
```

Open http://localhost:3000 — the first load triggers a feed sweep and builds the homepage cache.

## Adding sources

All sources live in [`lib/sources-expanded.ts`](lib/sources-expanded.ts). Each entry looks like:

```ts
{
  id: "example-world",          // unique kebab-case id
  name: "Example News",         // publisher name shown on cards
  feedName: "World",            // which of their feeds this is
  url: "https://example.com/rss/world.xml",
  category: "World News",       // display chip in the UI
  group: "general",             // ordering bucket (general | technology | sports | politics | business | science | regional)
  lang: "en",
  reputable: true,              // optional: eligible for the Breaking ticker
  enabled: true,
}
```

After editing, run `npx prisma db seed` to sync the catalog into the database.

> **Note on content rights:** Lumina displays headlines, snippets, and thumbnails from feeds and links readers to the original publisher. It does not rehost articles. You are responsible for ensuring you have the right to consume and display any feed you add.

## Keeping the feed fresh

Two refresh modes, picked automatically:

- **Persistent hosts** (a container, VPS, or `next start` anywhere) — a built-in in-process timer regenerates the homepage cache every `REFRESH_INTERVAL_MINUTES` (default 15). Nothing to configure.
- **Serverless hosts** — in-process timers don't survive between invocations, so point any external scheduler (your platform's cron, or a free service like cron-job.org) at:

  ```
  GET /api/cron/refresh
  Authorization: Bearer <CRON_SECRET>
  ```

## Branding your instance

Everything user-visible is driven by environment variables — no code changes needed:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_APP_NAME` | App name shown across the UI and metadata |
| `NEXT_PUBLIC_APP_URL` | Canonical URL for Open Graph / sitemap / RSS |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Contact shown on legal pages |
| `NEXT_PUBLIC_COPYRIGHT_HOLDER` | Footer / legal copyright holder |
| `NEXT_PUBLIC_KOFI_URL` / `NEXT_PUBLIC_PAYPAL_URL` | Optional donation links (hidden when unset) |

## Deploying

Lumina is a standard Next.js + PostgreSQL app — it runs anywhere Next.js runs (a container platform, a VPS with `next start` behind a reverse proxy, or a serverless host plus an external cron). Build with:

```bash
npm run build   # runs prisma generate + next build
npm start
```

Apply the schema on first deploy with `npx prisma migrate deploy` (or `prisma db push` for quick setups), then seed your sources.

## API overview

| Route | Purpose |
|---|---|
| `GET /api/homepage` | The cached, diversified feed powering the homepage |
| `POST /api/refresh` | Cold-start cache build (rate-limited; short-circuits when fresh) |
| `GET /api/cron/refresh` | Scheduler hook (Bearer `CRON_SECRET`) |
| `POST /api/like` | Toggle a story like (IP-hashed, rate-limited) |
| `GET /api/trending` | Most-liked stories of the past N days |
| `POST /api/submit-rss` | Public "suggest a source" form (SSRF-guarded, rate-limited) |
| `GET /rss.xml` | Your aggregated feed, re-exported as RSS |

## Contact

Questions, feedback, or source suggestions: **contact@rupokri.ca**

## License

[MIT](LICENSE) © Rifat Rupok

Free to use, modify, and redistribute for any purpose — commercial or personal — as long as the copyright notice and license text are preserved, crediting the original creator.
