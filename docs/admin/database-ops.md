# Superadmin — Database Operations Runbook

Operational guide for diagnosing and fixing critical database issues on the live
Reservatoo project. Covers the issues found and fixed in the 2026-08-16 audit,
plus the exact commands and SQL patterns used.

---

## 1. Architecture Facts (read first)

| Fact | Detail |
|------|--------|
| Live project | `reewcfpjlnufktvahtii.supabase.co` |
| DB management | **Dashboard SQL editor only** — no psql / no Supabase CLI on the dev box |
| Schema source | Live DB is the source of truth. Repo reference: `supabase/live-schema.sql` (105 tables, generated from the PostgREST spec) |
| Repo migrations | 44 files — applied-fixes only. **Do NOT run them against live** (they diverge; some would re-break the app) |
| Keys | `.env`: `VITE_SUPABASE_ANON_KEY` (client, RLS-bound) + `SUPABASE_SECRET_KEY` (service role, bypasses RLS) |
| Email confirmation | DISABLED — signup returns `access_token` immediately |
| Roles schema | `roles.id` is **TEXT** ('customer','admin','superadmin'...) with a `name` column — NOT BIGINT 1-7 |

### Known schema divergences (repo vs live)
- `roles`: repo BIGINT 1-7 + `role` column; live TEXT ids + `name` column
- 5 repo tables **missing live** (verified unused by the app — intentionally absent):
  `chef_access_logs`, `partner_restaurants`, `subscription_transactions`, `time_slots`, `user_preferences`
- `restaurant_locations.address` is **jsonb** live (app type: `string | RestaurantLocationAddress | Json`)
- `restaurant_settings` is a **KV store** (`setting_key`/`setting_value`) — no `default_seating_duration` column
- `restaurant_appearance_settings` has `theme` (jsonb), not `primary_color`
- Regional tables are `regional_plan_features` / `regional_plan_pricing` (not `regional_features`/`regional_pricing`)

---

## 2. Critical Issues Catalog

### 2.1 Signup completely broken (FIXED)
**Symptom:** "unable to add new to database"; no new user ever created (live DB had 9 users, all Mar–May 2025).

**Root cause (2 bugs, both in the LIVE DB):**
1. `handle_new_user` trigger hardcoded `role_id = 7` — live `roles` uses TEXT ids → FK violation
   (`user_roles_role_id_fkey`) aborted the whole trigger → `auth.users` insert rolled back.
2. A broken audit trigger on `user_roles` wrote TEXT into `audit_logs.record_id` (uuid) →
   "column record_id is of type uuid but expression is of type text" — surfaced only after bug 1 was fixed.

**Fix (applied live + repo):**
- `supabase/migrations/20260816000001_fix_handle_new_user_role_id.sql` — schema-agnostic role-id
  resolution (checks for a `role` column → BIGINT schema, else `name` column → TEXT schema;
  case-insensitive `lower()`), per-insert `BEGIN/EXCEPTION` isolation so one table failure can never
  abort profile creation again.
- `supabase/migrations/20260816000002_fix_user_roles_audit_trigger.sql` — DO block drops ALL
  non-internal triggers on `user_roles`, recreates the correct `audit_role_changes()` →
  `role_change_audit`, reattaches `role_audit_trigger`.
- Client: `src/hooks/auth/useAuthActions.tsx` maps DB errors
  (`/violates|constraint|permission denied|duplicate key/i`) → "Signup failed. Please try again."

**Verify:** test signup creates 4 rows — `profiles`, `user_roles` (role='customer', role_id='customer'),
`loyalty_points` (0/Bronze), `notification_preferences`. Clean up test users via
`DELETE /auth/v1/admin/users/{id}`.

### 2.2 Six broken RPC functions (FIXED)
All probed live, fixed, and re-verified HTTP 200. Fix file:
`supabase/fix_broken_rpc_functions_dashboard.sql` (paste-ready) /
`supabase/migrations/20260816000003_fix_broken_rpc_functions.sql` (commented).

| Function | Live error | Fix |
|----------|-----------|-----|
| `get_restaurant_location_details` ⚠️ **app-facing** (src/api/location.ts:76) | 42804 jsonb≠text col 3 | `address` is **jsonb** live; dropped `partner_restaurants` join (missing live); `COALESCE(zip, zip_code)` / `COALESCE(phone, phone_number)`; role + admin access checks |
| `find_available_time_slots` | 55000 "restaurant_settings not assigned" | No `time_slots` table + KV `restaurant_settings` → defaults 11:00–22:00 / 90 min; **`t.table_id`** (live `check_table_availability` returns `table_id`, not `id` — old repo body had this latent bug too) |
| `get_available_roles` | 42703 column "role" doesn't exist | `SELECT id, name AS role FROM roles` (TEXT ids) |
| `get_restaurant_customization_data` | 42703 a.primary_color missing | Live table has `theme` (jsonb) — return that |
| `get_regional_features` | 42P01 regional_features missing | Rewrite to live `regional_plan_features` |
| `get_regional_pricing` | 42P01 regional_pricing missing | Rewrite to live `regional_plan_pricing` |

### 2.3 `get_restaurant_settings` permission denied (FIXED)
**Symptom:** 42501 "permission denied for function get_restaurant_settings" (anon).
**Root cause:** function exists live with param `rid` (text) but anon lacked EXECUTE.
**Fix:** signature-agnostic grant DO block — `supabase/migrations/20260816000004_grant_get_restaurant_settings.sql`.
**Verify:** probe with `{"rid": "<restaurant_id>"}` → HTTP 200 with full settings JSON.
**Note:** the app never calls this function (types.ts only) — latent consistency fix.

### 2.4 Migration conflicts (FIXED)
5 migrations would **re-break the app** if applied to live (old broken function bodies, hardcoded
`role_id = 7`, pre-TEXT-roles schema, 5 tables that don't exist live). Deleted in commit `8833ea3`:
- `20260101000000_initial_schema.sql`
- `20260311022731_...`, `20260313215412_...`, `20260401183541_...` (old `handle_new_user` versions)
- `20260507000000_fix_handle_new_user.sql`

Remaining 44 migrations are conflict-free (idempotent or already applied).

---

## 3. Diagnostic Toolkit (commands used)

### 3.1 Dump the live schema (OpenAPI spec)
```bash
cd /tmp/opencode/reservatoo-saas && set -a && . ./.env && set +a
URL="https://${VITE_SUPABASE_URL#https://}"; URL="${URL%/}"
curl "$URL/rest/v1/" -H "Accept: application/openapi+json" > /tmp/opencode/live-spec.json
# Parse to a table/column map:
python3 - <<'EOF'
import json
spec = json.load(open('/tmp/opencode/live-spec.json'))
live = {name: {c: p.get('format') for c, p in d.get('properties', {}).items()}
        for name, d in spec['definitions'].items()}
json.dump(live, open('/tmp/opencode/live-schema.json', 'w'), indent=1)
print(len(live), 'tables')
EOF
```
> Note: `Accept: application/vnd.pgrst.object+json` FAILS with PGRST107 — use `application/openapi+json`.

### 3.2 Probe an RPC function live
```bash
curl -s -w "\nHTTP %{http_code}\n" -X POST "$URL/rest/v1/rpc/{function_name}" \
  -H "apikey: $VITE_SUPABASE_ANON_KEY" -H "Content-Type: application/json" \
  -d '{"arg_name": "value"}'
```

**Error code interpretation:**
| Code | Meaning | Action |
|------|---------|--------|
| `PGRST202` | Wrong param names/signature | Check the real signature (types.ts or live spec) and retry — NOT necessarily broken |
| `42xxx` (42703, 42804, 42P01) | Column/type/relation error inside the body | Function is genuinely broken — fix the body |
| `55xxx` (55000) | Runtime exception (e.g., unassigned record) | Fix the body logic |
| `42501` | Permission denied (missing EXECUTE or RLS `is_admin()` policy) | Grant EXECUTE or make the function SECURITY DEFINER |

### 3.3 Real IDs for probes
```text
restaurant: 401b73e6-1e70-462d-98c8-ca27f65153d5
location:   cd4ce971-6100-4bfb-9c27-82198503ce30
chef:       0c6c0c65-e7e5-47ef-81b1-2609b98ea229
```

### 3.4 Audit migrations vs live schema
```bash
# Extract repo tables:
grep -h "CREATE TABLE" supabase/migrations/*.sql | grep -oP 'public\.\w+' | sort -u > /tmp/opencode/repo-tables.txt
# Cross-reference script: /tmp/opencode/audit-schema-refs.py
# (extracts CREATE TABLE / CREATE FUNCTION / trigger names from migrations,
#  cross-refs against /tmp/opencode/live-schema.json)
```

### 3.5 Build & test
```bash
npm run build          # ~3 min; "Unknown input options" + chunk-size lines are warnings, not errors
NODE_OPTIONS=--max-old-space-size=2048 npx jest --runInBand --no-cache   # 16 suites / 102 tests
```

### 3.6 Git push pattern
```bash
git remote set-url origin "https://${GITHUB_PAT}@github.com/slab1/reservatoo-saas.git"
git push origin main
git remote set-url origin "https://github.com/slab1/reservatoo-saas.git"
```

---

## 4. SQL Fix Patterns (dashboard SQL editor)

> **Dashboard editor rules:** paste the ENTIRE statement/block — a fragment gives
> "syntax error at or near WHERE". `--` comments can get mangled on paste → keep
> dashboard copies comment-free (files named `*_dashboard.sql`).

### 4.1 Replace a function whose return type changed (42P13)
`CREATE OR REPLACE` cannot change a return type. Drop every overload by name first:
```sql
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname IN ('fn_a', 'fn_b')
  LOOP
    EXECUTE 'DROP FUNCTION ' || r.sig;
  END LOOP;
END $$;
```

### 4.2 Re-grant EXECUTE after DROP (DROP removes grants)
```sql
GRANT EXECUTE ON FUNCTION public.fn_a(uuid) TO anon, authenticated, service_role;
```
Signature-agnostic variant (grants every overload by name):
```sql
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'fn_a'
  LOOP
    EXECUTE 'GRANT EXECUTE ON FUNCTION ' || r.sig || ' TO anon, authenticated, service_role';
  END LOOP;
END $$;
```

### 4.3 SECURITY DEFINER (42501 from RLS `is_admin()` policies)
Plain SQL functions run with invoker rights → RLS policies calling `is_admin()` block anon.
Tables with such policies: `roles`, `regional_plan_features`, `regional_plan_pricing`
(not `restaurant_appearance_settings`). Fix: add `SECURITY DEFINER` to the function.

### 4.4 Dump live function definitions (before fixing)

```sql
SELECT p.proname, pg_get_functiondef(p.oid) AS def
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.proname IN ('fn_a', 'fn_b')
ORDER BY p.proname;
```

### 4.5 Feature-flag layer (migration 20260817000014)

- **Tables**: `subscription_plans` (active plans keyed by `plan_key`: free/basic/starter/professional/enterprise), `subscription_features` (25-feature catalog, `UNIQUE(name)`), `plan_features` (`UNIQUE(plan_id, feature_key)`; **no** FK feature_id → catalog — loose by design), `restaurant_partners` (user → plan link), `restaurant_feature_overrides` (`UNIQUE(restaurant_id, feature_key)`, RLS: platform-admin write / owner read).
- **Plan normalization**: legacy duplicates (Basic `c4f8384e`, Premium `df25cd0e`, Enterprise `397929bf`) are **deactivated** (`is_active=false`), not dropped — `plan_key` unique collision with the canonical set. Free = `a25d3dd7` (`plan_key 'free'`). Seeded feature counts: Free 5 / Basic 11 / Starter 16 / Professional 20 / Enterprise 25.
- **RPCs** (SECURITY DEFINER, caller-gated → `not authorized` otherwise): `get_restaurant_features(uuid)` returns `(feature_key, enabled, source plan|override)`; `has_feature(uuid, text)` returns boolean. Override always wins over plan. Plan resolution order: partner.subscription_plan_id (owner OR admin) → restaurants.plan_id → Free.
- **Overrides apply instantly** in the DB; the frontend caches feature sets for 60 s (`src/services/feature-flags.ts`) and busts the cache on write.
- **Gotchas**: seeding `plan_features` requires the `UNIQUE(plan_id, feature_key)` constraint (added in the migration); feature keys must match `subscription_features.name` for correct `source` semantics; `GRANT EXECUTE` on the RPCs for `authenticated` if re-created (postgres role has it by default).

---

## 5. Reference Files

| File | Purpose |
|------|---------|
| `supabase/live-schema.sql` | 105-table schema reference (generated from live spec) |
| `supabase/fix_handle_new_user_dashboard.sql` | Signup trigger fix (paste-ready) |
| `supabase/fix_user_roles_audit_trigger_dashboard.sql` | user_roles audit trigger fix (paste-ready) |
| `supabase/fix_broken_rpc_functions_dashboard.sql` | 6 RPC fixes (paste-ready) |
| `supabase/fix_get_restaurant_settings_grant_dashboard.sql` | settings grant (paste-ready) |
| `supabase/migrations/20260816000000`–`0004` | Same fixes as commented migrations |
| `supabase/migrations/20260817000014_feature_flags.sql` | Feature-flag layer (catalog, plan_features seeds, overrides, RPCs) |
| `/tmp/opencode/live-spec.json` / `live-schema.json` | Live schema artifacts |
| `/tmp/opencode/audit-schema-refs.py` | Migration-vs-live audit script |

## 6. Key Gotchas (hard-won)

1. **`exec_sql(sql_query)`** exists live but is gated: "Access denied: admin role required" (both anon and service role) — do not rely on it.
2. **Service role** bypasses RLS for REST queries; `auth.users` only via `/auth/v1/admin/users`.
3. **`profiles` has NO INSERT policy** — the trigger is the only profile creator.
4. **anon SELECT on `profiles`** fails with "permission denied for function is_admin" — use service role for diagnostics.
5. **Build regenerates** `supabase/functions/mcp/index.ts` (gitignored) — never commit it.
6. **`npm run build`** may mutate `package.json`/`bun.lock` via the browserslist hook — revert both if changed.
7. **CI Type Check = `npx tsc -b --noEmit`**, NOT plain `tsc --noEmit` (root tsconfig.json is a solution file → plain check is a silent no-op). New tables/RPCs must be added to `src/integrations/supabase/types.ts` before typed `supabase.from(...)` / `.rpc(...)` calls compile (feature-flag layer hit this in CI).