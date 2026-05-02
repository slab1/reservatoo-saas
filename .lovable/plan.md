# Project Review: Reservatoo SaaS

A restaurant reservation platform on React 18 + Vite + Supabase. The feature surface is large (52 pages, 40+ component groups, 32 migrations, 60+ API modules) and broadly functional, but there are **blocking build errors**, **active security findings**, and significant **code-bloat/dead-code** that should be addressed.

## Health snapshot

- **Build:** Failing — 3 TypeScript errors (see Priority 1).
- **Security:** 3 active findings from supabase_lov scanner (1 error, 2 warn) + 293 Supabase linter warnings (mostly mutable function search_path + public-callable SECURITY DEFINER funcs).
- **Architecture:** Solid — RLS-first, separate `user_roles` table, `has_role`/`is_admin` SECURITY DEFINER, custom-types augmentation pattern. Auth flow recently rewritten and clean.
- **Bloat:** 36 utils files (multiple overlapping perf/security/error modules), 42 one-off `scripts/*.cjs`, debug files at repo root (`debug_role.js`, `fix-data.cjs`, `system-diagnostics.cjs`, `test-app.cjs`, `test-forms.cjs`, `test-rpc.ts`, `supabase-cli.zip`).

---

## Priority 1 — Fix build errors (blocking)

1. `src/pages/SignUp.tsx:57` — `acceptTerms: false` defaultValue conflicts with Zod `z.literal(true)`. Change default to `false as true` cast OR loosen schema to `z.boolean().refine(v => v, ...)`.
2. `src/components/inventory/IngredientForm.tsx:85` — `reorder_threshold` not on `InventoryItem`. Schema/type mismatch — either rename to the real column (`min_stock` / `reorder_level` per the table) or add to custom-types augmentation.
3. `src/components/events/SpecialEventForm.tsx:81` — `specialEventApi.create` payload missing `event_type`, `event_time`, `guest_count`, `contact_name` etc. as top-level fields. Flatten the payload to match the `SpecialEvent` type instead of nesting in `payload`.

## Priority 2 — Security findings (active)

1. **Realtime cross-user leak (ERROR)** — Realtime policy `allow_select_specific_public_topics` lets any authenticated user subscribe to `public:notifications:<other_uid>`. Replace with `topic = 'public:notifications:' || auth.uid()::text`.
2. `**special_events.user_is_admin` column (WARN)** — Privilege-escalation footgun. Drop the column; derive admin from `user_roles` only.
3. `**api_usage_logs_insert_admin` policy (WARN)** — Uses `auth.jwt() ->> 'role'` which is always `authenticated`/`anon`. Switch to `is_admin()`. Currently silently blocks all logging.

## Priority 3 — Supabase linter (293 warnings)

- Set `SET search_path = public` on every SECURITY DEFINER function missing it (lint 0011).
- Revoke `EXECUTE … FROM anon, public` on SECURITY DEFINER funcs that aren't intentionally public (lint 0028).
- Tighten public storage bucket SELECT policies so they don't allow listing (lint 0025).
- Enable Leaked Password Protection in Supabase Auth dashboard (manual toggle).

## Priority 4 — Code cleanup / dead code

- `src/utils/` **overlap:** consolidate
  - perf: `performance.ts` + `performance-monitoring.ts` + `performance-optimizer.ts` + `performance-tracker.ts` + `performance-utils.ts` + `production-monitoring.ts` + `production-optimizations.ts` → 1–2 files.
  - security: `security-hardening.ts` + `security-middleware.ts` + `security-validation.ts` + `content-security-policy.ts` → 1 file.
  - errors: `error-handling.ts` + `error-tracking.ts` + `error-monitoring.ts` (already an alias) + `enhanced-error-handler.ts` → 1 file.
  - cache: `advanced-cache.ts` + `advanced-cache-manager.ts` → 1 file.
- **Stray docs:** consolidate `ADMIN_TESTING_GUIDE.md`, `ADMIN_TESTING_PROCEDURES.md`, `ADMIN_WORKFLOW.md`, `SECURITY_IMPLEMENTATION.md`, `SEEDING.md` into `docs/`.

## Priority 5 — Recommended polish

- Remove `public/f` (looks accidental).
- Tighten `BookingForm.tsx`/`Booking.tsx`/`EnhancedDashboard.tsx` (multiple "Enhanced/Advanced" duplicates of pages — `Restaurants.tsx` vs `EnhancedRestaurants.tsx`, `Favorites.tsx` vs `EnhancedFavorites.tsx`, `Header.tsx` vs `EnhancedHeader.tsx`). Pick one and delete the other to remove confusion.
- `index.html` SEO/meta + JSON-LD audit (per earlier SEO findings).

---

## Suggested execution order

1. Fix the 3 build errors → preview is restored.
2. Run a single migration that addresses the 3 supabase_lov findings + the search_path/EXECUTE hardening (one consolidated file).
3. Refactor pass: consolidate utils & dedupe Enhanced/non-Enhanced page pairs (one PR per area).

## Scope question

This plan is wide. Tell me which priorities to take in this round:

- **A.** Just P1 (unblock the build).
- **B.** P1 + P2 (build + active security findings).
- **C.** P1 + P2 + P3 (build + all DB security hardening).
- **D.** Everything including cleanup/refactor (multi-step, larger diff).