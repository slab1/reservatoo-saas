# Monitoring Alerts + Production Readiness Pass

## What you get

A working alerting layer on the Post-Launch Monitoring page: you set thresholds for error rate and database latency (plus memory and page load), and the page raises a visible alert and a toast the moment a threshold is crossed, with a history of what fired and when.

Alongside that, a cleanup of the items still standing between this project and a production launch.

## 1. Alerting rules

New file `src/utils/alerting.ts` — a small, framework-free rules engine:

- Rule shape: `{ id, label, metric, comparator, threshold, severity, enabled }`
- Metrics covered: error rate (%), DB latency (ms), errors in the last hour (count), memory usage (%), average page load (ms)
- Defaults: error rate above 1% critical / above 0.5% warning, DB latency above 500ms warning / above 1500ms critical, memory above 85% warning
- Thresholds persist in `localStorage` so they survive a refresh
- `evaluateRules(snapshot, rules)` returns triggered alerts; a per-rule cooldown (default 5 minutes) stops the 30-second refresh loop from spamming the same alert

Changes to `src/pages/PostLaunchMonitoring.tsx`:

- Measure real DB latency each refresh via the existing `systemHealthMonitor.performHealthCheck()` (it already times a `restaurants` probe query) and surface it as a new "DB Latency" metric card
- Feed the metric snapshot through `evaluateRules` on every refresh
- New Alerts tab with an active-alerts banner, a threshold editor (enable switch plus numeric threshold per rule, with Save and Reset to defaults), and an alert history table (time, rule, value, threshold, severity) capped at the last 50 entries
- Fire a toast on each newly triggered alert so it is noticed without sitting on the page
- Log every triggered alert through `errorTracker` so critical alerts join the existing error stream

No new database tables — alerts are evaluated client-side from metrics this page already collects.

## 2. Production-readiness fixes

Already resolved, no action needed: the global ErrorBoundary is wired in `src/App.tsx`, so the readiness report's claim that it is missing is stale.

Remaining work:

- Stripe webhook: `supabase/config.toml` sets `verify_jwt = false` for `stripe-webhook`, which is correct since Stripe cannot send a JWT. Confirm the function verifies the Stripe signature with `STRIPE_WEBHOOK_SECRET` and rejects unsigned requests, and add that check if it is absent. Same review for `seed-demo-data`, which must not be callable anonymously in production.
- SECURITY DEFINER exposure: re-run the Supabase linter and revoke `EXECUTE` from `anon` on any state-mutating function still exposed (the report flags `award_loyalty_points` and the role-change helpers as highest risk).
- Refresh `PRODUCTION_READINESS_REPORT.md` so it reflects the real current state instead of already-fixed blockers.

Manual step only you can do: enable Leaked Password Protection in the Supabase dashboard auth settings. It cannot be set from code.

## Technical notes

- Alert evaluation is pure and side-effect free; the page owns persistence and toasts.
- Cooldown state lives in a `useRef` map so re-renders do not reset it.
- DB latency reuses the existing health monitor rather than adding a query, so extra load is one indexed `select id limit 1` per 30-second refresh.
- Thresholds are stored under a single versioned localStorage key so a future shape change can migrate cleanly.