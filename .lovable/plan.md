# Pre-Shipping Readiness Audit — Reservatoo

Goal: Produce a concrete, evidence-backed report covering scalability, fault tolerance, security posture, performance, and operational readiness — plus a prioritized fix list before final shipping. No feature code changes in this pass; only investigation + a remediation plan (and, on approval, targeted fixes).

## Scope of the Audit

### 1. Database & Backend Scalability (Supabase/Postgres)
- Run `supabase--linter` for RLS gaps, missing indexes, overly permissive policies.
- Run `supabase--slow_queries` to rank the top offenders; `EXPLAIN ANALYZE` the worst.
- Verify every high-traffic table (`reservations`, `restaurants`, `notifications`, `audit_logs`, `capacity_monitoring`) has indexes on filter/sort columns and FKs.
- Check for N+1 patterns in `src/api/**` (esp. reservation, restaurant, loyalty queries).
- Confirm the 1000-row PostgREST cap isn't silently truncating lists (pagination present).
- Review Realtime subscriptions — count active channels, verify cleanup, check PII exclusion.

### 2. Fault Tolerance & Resilience
- Error boundaries: verify `GlobalErrorBoundary` wraps the app and route-level boundaries exist for lazy chunks.
- Network failure handling: retries, timeouts, offline UX (`OfflineIndicator`, `sw.js`, `offline.html`).
- Edge functions: check each (`create-payment-intent`, `stripe-webhook`, `complete-payment`, `verify-payment`, `external-api`, `send-reservation-email`, `seed-demo-data`) for try/catch, idempotency (esp. webhook), explicit status codes, JWT verification.
- Auth race conditions: re-verify `useAuthSession` safety timeouts still hold.
- Stripe webhook: signature verification, replay protection, DB idempotency key.

### 3. Security Posture
- Run `security--get_scan_results` and `security--run_security_scan`.
- Confirm no `service_role` key in frontend bundle; grep client code.
- Verify RLS on all 90+ tables; confirm `has_role()` pattern used, no client-side admin checks.
- Check secrets configured for all edge functions.
- CSP / security headers via hosting (meta tags won't cut it for prod).

### 4. Frontend Performance & Bundle
- Inspect Vite bundle: chunk sizes, code-splitting on routes (React.lazy already used — verify coverage).
- LCP image preload; image formats (AVIF/WebP via `vite-imagetools` if applicable).
- React Query cache config: staleTime, gcTime, retry policy.
- Check for memory leaks: unbounded subscriptions, intervals without cleanup.

### 5. Observability & Ops
- Confirm `productionMonitoring.init()` wired in `main.tsx`.
- Error tracking pipeline: where do captured errors go? (currently console — flag if no sink).
- Edge function logs accessibility.
- Health check endpoint / `SystemStatusIndicator` surfaced somewhere for admin.

### 6. SEO & PWA (shipping hygiene)
- `<title>`, meta description, OG tags per route (verify not defaults).
- `sitemap.xml`, `robots.txt` current.
- PWA install prompt + service worker cache-busting strategy.

## Deliverable

A single `PRODUCTION_READINESS_REPORT.md` at repo root containing:
- Executive summary (Go / Go-with-caveats / No-go)
- Findings grouped by area, each with: severity (Critical/High/Med/Low), evidence (file:line or query), impact, recommended fix.
- Prioritized remediation checklist (must-fix before ship vs. post-ship).
- Capacity guidance: expected concurrent-user ceiling with current Supabase tier, and the first bottleneck that will bite.

## Follow-up (separate approval)
After you review the report, I'll propose a second plan implementing the "must-fix before ship" items only — nothing changes in this pass beyond generating the report.

## Technical notes
- Read-only tools used: `supabase--linter`, `supabase--slow_queries`, `supabase--read_query`, `security--*`, `code--view`, `rg`, `analytics--read_project_analytics`.
- No migrations, no code edits, no deploys during audit.
- Estimated effort: ~15–20 tool calls; single response producing the report.
