Goal

Take Reservatoo from its current state to a polished, production-ready final-year project you can demo, submit, and launch publicly.

## Current State (Quick Audit)

- **Working**: Auth, restaurant browse/search, reservations, RLS security hardened, Stripe payments wired, admin/staff/owner dashboards, PWA basics.
- **Weak spots**: Search UX is basic (single input + filters, no ranking/typo tolerance/recent searches), 259 Supabase linter warnings, tests broken, leaked-password protection off, some duplicate/unused utils, no landing SEO polish, no analytics, no error monitoring in production, README/docs thin for a graduation submission.

---

## Plan — 6 Phases

### Phase 1 — Fix & Polish Search (your main ask)

Rebuild the restaurant search into something demo-worthy.

- **Global search bar** in header (⌘K / Ctrl+K command palette using shadcn `Command`).
- **Full-text search** on restaurants: add a Postgres `tsvector` column + GIN index + trigger; RPC `search_restaurants_v2(query, filters)` returning ranked results.
- **Typo tolerance** via `pg_trgm` similarity fallback when no FTS hits.
- **Filter chips**: cuisine, price, city, rating, "open now", features — synced to URL.
- **Sort**: relevance / rating / distance (uses existing PostGIS) / price.
- **Recent + popular searches** stored in `localStorage` and shown in empty state.
- **Debounced live results** with skeleton loaders; empty & error states.
- **Highlight** matched terms in results.

### Phase 2 — Production Hardening

- Resolve remaining **Supabase linter warnings** (search_path on functions, unused indexes, tighten remaining broad policies).
- Turn on **Leaked Password Protection** (dashboard toggle — I'll remind you).
- Add **rate limiting** on auth + booking edge functions.
- Add **global error boundary** + user-friendly fallback page (already partly there — finish it).
- **Env validation** at boot (`src/config/env.ts`) — fail fast if required keys missing.
- Wire **error monitoring** (Sentry free tier) + **web-vitals** logging.

### Phase 3 — Quality: Tests & CI

- Fix vitest config (currently Jest-style leftovers) and get the existing tests green.
- Add smoke E2E with Playwright: signup → search → book → confirm.
- Add a GitHub Actions workflow: typecheck + lint + test on PR.

### Phase 4 — UX & Design Polish

- Consistent empty states, loading skeletons, and toast messages across pages.
- Fix responsive issues on Restaurants, Booking, and Admin pages at mobile widths.
- Accessibility pass: focus rings, aria-labels, color contrast on badges.
- Home page hero: stronger headline, real featured restaurants, testimonials section.

### Phase 5 — SEO & Metadata (needed before publish)

- Real `<title>` and meta description per route (react-helmet-async).
- Open Graph + Twitter card tags with a branded OG image.
- `sitemap.xml` + `robots.txt` generated at build.
- JSON-LD `Restaurant` schema on restaurant detail pages.
- Proper favicon set + `manifest.json` icons.

### Phase 6 — Submission & Go-Live

- **README rewrite**: project overview, architecture diagram, tech stack, features list, screenshots, setup instructions, security notes — the version an examiner reads.
- **Docs**: keep `docs/` clean (architecture.md, security.md, api.md, deployment.md).
- Seed demo data (already have `seed-demo-data` function) so reviewers see a populated app.
- Create a **demo admin account** with a documented password for examiner.
- Final security scan → publish to `reservatoo-saas.lovable.app` → optionally connect a custom domain.

---

## Deliverables per Phase

1. New search RPC + migration + revamped `RestaurantSearch.tsx` + command palette.
2. Migration closing linter warnings + Sentry + rate limiter edge function.
3. Working `bun test` + Playwright smoke + CI workflow file.
4. Polished pages (Home, Restaurants, Booking, Profile, Admin).
5. SEO helpers + OG image + sitemap script.
6. New README + demo data seeded + published live URL.

---

## Question Before I Start

This is 6 phases of work — too big for one turn. **Which order do you want?** I recommend:

- **Option A (recommended)**: Do Phase 1 (search) now — it's the biggest visible win and matches your explicit ask. Then tackle 2–6 one at a time.
- **Option B**: Do Phases 1 + 5 + 6 first (search + SEO + publish) so you have something live to show ASAP, then harden.
- **Option C**: You pick a custom order.

Reply with A, B, or C (and any tweaks) and I'll start.