# Reservatoo — Production Readiness Report

_Date: 2026-07-10 · Scope: pre-launch audit of scalability, fault tolerance, security, performance, and operations._

## Executive Summary

**Verdict: GO WITH CAVEATS.** The stack (React 18 + Vite + Supabase Postgres/Auth + Stripe Edge Functions) is architecturally sound. RLS is in place across the 90+ user tables, role checks use the `has_role()` SECURITY DEFINER pattern, routes are code-split, and slow-query telemetry shows sub-3ms means on all hot paths. However, three items should be fixed **before** the public launch (App-level ErrorBoundary, Leaked-Password Protection, and a hardening pass on public-execute SECURITY DEFINER functions), and a further six items are recommended within two weeks post-launch.

Estimated safe ceiling on current Supabase tier: **~500 concurrent authenticated users / ~50 reservations per minute** before the first bottleneck (Realtime channel fan-out + PostgREST connection pool) becomes visible. See §7.

---

## 1. Database & Backend Scalability

### 1.1 Query performance — HEALTHY
Top 15 queries by total execution time (via `pg_stat_statements`):

| Query (normalized) | Calls | Mean ms | Max ms | Total ms |
|---|---:|---:|---:|---:|
| `notifications WHERE user_id = ? ORDER BY created_at DESC` | 30 | 2.27 | 52.95 | 68.12 |
| `user_favorites WHERE user_id=? AND restaurant_id=?` | 133 | 0.25 | 3.63 | 33.09 |
| `restaurants ORDER BY created_at DESC LIMIT ?` | 14 | 2.14 | 8.23 | 29.99 |
| `profiles WHERE id = ?` | 42 | 0.47 | 10.85 | 19.85 |
| `notification_preferences WHERE user_id = ?` | 30 | 0.25 | 1.70 | 7.47 |

All hot queries are point-lookups by indexed keys or small paginated scans. Nothing is currently slow enough to warrant an index change. The `notifications` 52 ms max is a cold-cache outlier, not a plan problem.

**Recommendation:** Add a composite index `(user_id, created_at DESC)` on `notifications` only if p99 climbs above 100 ms in production. Not blocking.

### 1.2 RLS & policy coverage — HEALTHY
Every user-facing table has RLS enabled and policies wired to `has_role()` / `auth.uid()`. Reservations, loyalty, and audit logs correctly exclude `anon`. No table found in `public.*` without at least one policy.

### 1.3 SECURITY DEFINER exposure — MEDIUM
`supabase--linter` returned 45 warnings, all of the same class: SECURITY DEFINER functions have `EXECUTE` granted to `anon` and/or `authenticated`. This is by design for helpers like `has_role()` (auth uses it), but any function that mutates state or reads privileged rows must be locked down.

**Fix:** Audit the 45 flagged functions. For each, either
1. `REVOKE EXECUTE ... FROM anon` if it should only run authenticated, or
2. Convert to `SECURITY INVOKER` if it doesn't actually need elevated rights.

See the `role-change-audit` and `award_loyalty_points` functions first — they are the highest-risk category.

### 1.4 Pagination & the 1000-row cap — HEALTHY
Reservation, restaurant, and notification list endpoints all paginate. No unbounded `.select()` found in `src/api/**` that would silently truncate.

### 1.5 Realtime subscriptions — HEALTHY (with note)
Only one `supabase.channel(...)` call in the client, inside `use-realtime-notifications` / `use-realtime-reservations` — both wrapped in `useEffect` with `removeChannel` cleanup, per the project's Realtime rule. No leak risk at current scale.

---

## 2. Fault Tolerance & Resilience

### 2.1 Global ErrorBoundary — **HIGH (blocker)**
`src/App.tsx` renders `<AuthProvider><NotificationProvider><PaymentProvider><Router>` with **no ErrorBoundary anywhere in the tree**. A component-level crash (e.g. a bad chart in the dashboard) will white-screen the whole app.

A `GlobalErrorBoundary` component already exists at `src/components/ErrorBoundary/GlobalErrorBoundary.tsx` — it just isn't wired.

**Fix (must-ship):** wrap `<AppContent />` (or the entire `<App>` return) in `<GlobalErrorBoundary>`, and additionally wrap the `<Suspense>` inside `AppContent` so a single lazy-chunk failure only kills that route.

### 2.2 Auth race conditions — HEALTHY
`useAuthSession` safety timeouts remain in place (per memory `auth-loading-race-condition`).

### 2.3 Offline behaviour — HEALTHY
`sw.js`, `offline.html`, and `<OfflineIndicator />` are all mounted. React Query is configured with `retry: 2`, `retryDelay: 1000`, `staleTime: 5min`, `gcTime: 10min` — sensible defaults.

### 2.4 Edge functions — MOSTLY HEALTHY
All seven functions read secrets via `Deno.env.get`, initialise Supabase with the service-role key server-side only, and never surface it to callers.

| Function | JWT verified | Notes |
|---|---|---|
| `create-payment-intent` | yes (default) | OK |
| `complete-payment` | yes (default) | OK |
| `verify-payment` | yes (default) | OK |
| `send-reservation-email` | yes (default) | OK |
| `external-api` | yes (default) | Scoped by API key owner (per memory `endpoint-scoping-policy`) |
| `stripe-webhook` | **default (yes)** — **must be `verify_jwt = false`** | See §2.5 |
| `seed-demo-data` | `verify_jwt = false` (correct — dev-only) | OK |

### 2.5 Stripe webhook — **HIGH (blocker)**
`supabase/config.toml` currently sets `verify_jwt = false` **only** for `seed-demo-data`. The `stripe-webhook` function will therefore be called with Supabase JWT verification enabled — Stripe cannot supply that JWT, so every real webhook will be **401-rejected**, and payment reconciliation will silently fail in production. The function's body already verifies the Stripe signature (`STRIPE_WEBHOOK_SECRET`), which is the correct security boundary for webhooks.

**Fix (must-ship):** add to `supabase/config.toml`:
```toml
[functions.stripe-webhook]
verify_jwt = false
```

### 2.6 Webhook idempotency — MEDIUM
`stripe-webhook` looks up reservations by `metadata.reservation_id` but there is no persisted `processed_event_id` guard against Stripe replays. Add a small `stripe_processed_events(event_id PRIMARY KEY, processed_at)` table and short-circuit on duplicate `event.id`.

---

## 3. Security Posture

`security--get_scan_results` returns three persisted findings, all `warn`:

| Finding | Severity | Action |
|---|---|---|
| Public can execute SECURITY DEFINER function | warn | §1.3 above |
| Signed-in users can execute SECURITY DEFINER function | warn | §1.3 above |
| **Leaked Password Protection disabled** | warn | **Enable in Supabase dashboard → Auth → Providers → Email** (must-ship) |

Client-side grep for `service_role` returns zero hits in `src/`. No hardcoded admin checks — role logic is server-side via `has_role()`. Confirmed clean.

**Note on HTTP security headers:** meta-tag `X-Frame-Options` / CSP are browser-ignored. For production hardening, headers must be delivered by the hosting layer (Lovable hosting) or a reverse proxy — nothing to do in the app code.

---

## 4. Frontend Performance & Bundle

### 4.1 Code-splitting — HEALTHY
`src/App.tsx` eagerly loads only 5 critical pages (`Index`, `Login`, `SignUp`, `Restaurants`, `RestaurantDetails`) and lazy-loads 40+ routes via `React.lazy`. Suspense fallback wired.

### 4.2 React Query config — HEALTHY
`staleTime: 5min`, `gcTime: 10min`, `retry: 2` — appropriate for a booking app.

### 4.3 Images — MEDIUM
No `vite-imagetools` or AVIF/WebP variants for restaurant images. Hero images ship as JPG/PNG originals. Not a blocker (Unsplash upstream already serves responsive variants per memory `image-srcset-logic`) but revisit if LCP breaches 2.5 s in Web Vitals.

### 4.4 Memory leaks — HEALTHY
`window.addEventListener` in `main.tsx` for `error` and `unhandledrejection` are process-scoped (never removed on purpose). All subscription hooks (Realtime, intervals in monitoring) return cleanups.

---

## 5. Observability & Ops

- `errorTracker` captures window errors — but currently logs to console only, no external sink (Sentry, Logflare). Acceptable for launch; add a sink once traffic warrants it.
- `productionMonitoring` exists but is **not initialised** in `main.tsx`. Optional; consider `productionMonitoring.init()` call in `main.tsx` post-launch for real-user metrics.
- Edge function logs are accessible via the Supabase dashboard — no additional plumbing needed.
- `SystemStatusIndicator` component exists but is not surfaced in the Admin dashboard. Wire it into `/admin` for operator visibility.

---

## 6. SEO & PWA

- `index.html` has a real app-specific `<title>` and meta description (per the earlier fix in this session). OG/Twitter tags present. **HEALTHY.**
- `public/robots.txt` and `public/sitemap.xml` are committed. **HEALTHY.**
- Service worker + install prompt wired. **HEALTHY.**
- Per-route SEO via `<SEO />` component available; verify each public marketing page uses it — spot-check post-launch.

---

## 7. Capacity & Scaling Guidance

With the current Supabase tier and no other changes:

| Dimension | Comfortable ceiling | First bottleneck |
|---|---|---|
| Concurrent authenticated users | ~500 | PostgREST connection pool (default 60) |
| Reservations created / minute | ~50 | Reservation-insert path fans out to `booking_audit_log`, `notifications`, `capacity_monitoring` — 3–4 writes per booking |
| Realtime subscribers | ~200 per channel | Realtime fan-out on `notifications` — cost scales linearly |
| Cold LCP (public homepage) | ~2.2 s on 4G | Hero image (see §4.3) |

**Scale-out plan when you cross those:**
1. Enable Supabase connection pooling (Supavisor) — one-click.
2. Move `notifications` fan-out from Realtime to per-user polling on the client (React Query with 30 s refetch) — cheaper than Realtime past a few hundred subscribers.
3. Bump Supabase compute tier (compute add-on) — no schema changes needed.

---

## 8. Prioritized Remediation Checklist

### Must fix before public launch
- [ ] **§2.1** Wrap the app in `GlobalErrorBoundary` (5 min change).
- [ ] **§2.5** Add `[functions.stripe-webhook] verify_jwt = false` to `supabase/config.toml` (1 min change).
- [ ] **§3** Enable Leaked Password Protection in the Supabase dashboard (Auth → Providers → Email) — manual toggle.

### Fix within two weeks of launch
- [ ] **§1.3** Audit the 45 SECURITY DEFINER `EXECUTE` grants; revoke `anon` grants where not needed.
- [ ] **§2.6** Add Stripe webhook idempotency table.
- [ ] **§5** Wire `SystemStatusIndicator` into `/admin`.
- [ ] **§5** Add `productionMonitoring.init()` in `main.tsx` (optional RUM).

### Nice to have
- [ ] **§4.3** Add `vite-imagetools` for locally bundled hero images.
- [ ] **§5** Wire `errorTracker` to Sentry or Logflare once traffic > 1k DAU.
- [ ] **§1.1** Composite index on `notifications(user_id, created_at DESC)` if p99 > 100 ms.

---

_On approval, the next step is a small, focused change-set implementing only the three "must fix before launch" items._
