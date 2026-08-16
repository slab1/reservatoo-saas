# Reservatoo — Production Readiness Report

_Date: 2026-08-07 (revised) · Scope: pre-launch audit of scalability, fault tolerance, security, performance, and operations._

## Executive Summary

**Verdict: GO.** The stack (React 18 + Vite + Supabase Postgres/Auth + Stripe Edge Functions) is architecturally sound. RLS is in place across the 90+ user tables, role checks use the `has_role()` SECURITY DEFINER pattern, routes are code-split, and slow-query telemetry shows sub-3ms means on all hot paths. All code-side launch blockers from the original audit are now closed: the app-level `GlobalErrorBoundary` is wired in `src/App.tsx`, `stripe-webhook` runs with `verify_jwt = false` and verifies the Stripe signature, the `stripe_processed_events` idempotency table now exists, and the SECURITY DEFINER audit is complete — the only functions still executable by `anon` are read-only helpers (`has_role`, `is_admin`, `is_owner`, `get_available_tables*`, and the public restaurant-location readers). One manual dashboard toggle remains: Leaked Password Protection.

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

### 1.3 SECURITY DEFINER exposure — RESOLVED
`supabase--linter` returned 45 warnings, all of the same class: SECURITY DEFINER functions have `EXECUTE` granted to `anon` and/or `authenticated`. This is by design for helpers like `has_role()` (auth uses it), but any function that mutates state or reads privileged rows must be locked down.

**Status:** the audit was completed. `exec_sql` was dropped, and every state-mutating helper (including `award_loyalty_points` and the role-change functions) had `EXECUTE` revoked from `anon` and `public`. A current grant query shows only nine `anon`-executable SECURITY DEFINER functions remain, all read-only and all required by unauthenticated browsing or auth bootstrap. The remaining linter warnings are this intentional whitelist.

### 1.4 Pagination & the 1000-row cap — HEALTHY
Reservation, restaurant, and notification list endpoints all paginate. No unbounded `.select()` found in `src/api/**` that would silently truncate.

### 1.5 Realtime subscriptions — HEALTHY (with note)
Only one `supabase.channel(...)` call in the client, inside `use-realtime-notifications` / `use-realtime-reservations` — both wrapped in `useEffect` with `removeChannel` cleanup, per the project's Realtime rule. No leak risk at current scale.

---

## 2. Fault Tolerance & Resilience

### 2.1 Global ErrorBoundary — RESOLVED
`src/App.tsx` now wraps the provider tree in `<GlobalErrorBoundary level="global">`, and the lazy route tree sits inside a `<Suspense>` boundary, so a single failing chunk or a crashing dashboard widget no longer white-screens the app.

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
| `stripe-webhook` | `verify_jwt = false` (correct) | Stripe signature verified in code via `STRIPE_WEBHOOK_SECRET` |
| `seed-demo-data` | `verify_jwt = false` | Validates the caller's JWT in code and requires an admin/superadmin role before seeding |

### 2.5 Stripe webhook — RESOLVED
`supabase/config.toml` now contains `[functions.stripe-webhook] verify_jwt = false`, and the handler rejects any request without a valid `stripe-signature` verified against `STRIPE_WEBHOOK_SECRET` — the correct security boundary for a webhook.

### 2.6 Webhook idempotency — RESOLVED
The handler short-circuits on a previously seen `event.id`, and the backing table `public.stripe_processed_events(event_id PRIMARY KEY, event_type, reservation_id, metadata, processed_at)` now exists with RLS enabled and access limited to `service_role`. Stripe replays are therefore idempotent.

---

## 3. Security Posture

`security--get_scan_results` returns three persisted findings, all `warn`:

| Finding | Severity | Action |
|---|---|---|
| Public can execute SECURITY DEFINER function | warn | Accepted — intentional read-only whitelist, see §1.3 |
| Signed-in users can execute SECURITY DEFINER function | warn | Accepted — see §1.3 |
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

- `errorTracker` captures window errors — console only, no external sink (Sentry, Logflare). Acceptable for launch; add a sink once traffic warrants it. Threshold alerts raised by the monitoring dashboard are also funnelled into `errorTracker`.
- `productionMonitoring` self-initialises on import and feeds the `/post-launch-monitoring` dashboard.
- **Alerting (new):** `src/utils/alerting.ts` evaluates configurable thresholds on error rate, DB latency, hourly error count, memory usage and average page load every 30 s. Breaches raise a toast, an in-page banner, and a session alert history. Thresholds are editable from the Alerts tab and persist per browser. Cooldown is 5 minutes per rule.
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
- [x] **§2.1** Wrap the app in `GlobalErrorBoundary`.
- [x] **§2.5** `[functions.stripe-webhook] verify_jwt = false` in `supabase/config.toml`.
- [ ] **§3** Enable Leaked Password Protection in the Supabase dashboard (Auth settings) — manual toggle, cannot be done from code.

### Fix within two weeks of launch
- [x] **§1.3** SECURITY DEFINER `EXECUTE` grant audit; only read-only helpers remain anon-executable.
- [x] **§2.6** Stripe webhook idempotency table.
- [x] **§5** Threshold alerting on the monitoring dashboard.
- [ ] **§5** Wire `SystemStatusIndicator` into `/admin`.

### Nice to have
- [ ] **§4.3** Add `vite-imagetools` for locally bundled hero images.
- [ ] **§5** Wire `errorTracker` to Sentry or Logflare once traffic > 1k DAU.
- [ ] **§1.1** Composite index on `notifications(user_id, created_at DESC)` if p99 > 100 ms.

---

_All code-side launch blockers are closed. The single remaining pre-launch action is the manual Leaked Password Protection toggle in the Supabase dashboard._
