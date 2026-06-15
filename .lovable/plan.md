## P4–P5 Cleanup & Refactor (revised)

Goal: reduce dead code and duplication without touching DB, RLS, or the `scripts/` directory (kept for learning reference).

### 1. Root-level debris (delete)
- `debug_role.js`
- `apply-rls-fix.cjs`
- `fix-data.cjs`
- `system-diagnostics.cjs`
- `test-app.cjs`, `test-forms.cjs`, `test-rpc.ts`
- `supabase-cli.zip`, `supabase-cli.ps1`
- `.temp/profile`

Keep `scripts/` untouched (educational).

### 2. Resolve "Enhanced*" duplicates
Replace dead originals with their Enhanced versions, then update imports:
- `src/pages/EnhancedRestaurants.tsx` → `src/pages/Restaurants.tsx`
- `src/pages/EnhancedFavorites.tsx` → `src/pages/Favorites.tsx`
- `src/pages/EnhancedDashboard.tsx` → kept as-is only if routed; otherwise remove
- `src/components/EnhancedHeader.tsx` → fold into `src/components/Header.tsx` if Header is unused

Update references in `src/App.tsx` and `src/components/restaurants/RestaurantsPageLayout.tsx`.

### 3. Consolidate overlapping utilities
Merge into three canonical modules; re-export old names as thin shims for one release, then remove shims.

```text
performance-monitoring.ts ┐
performance-optimizer.ts  │
performance-tracker.ts    ├─►  src/utils/performance.ts
performance-utils.ts      │
use-performance.ts (hook stays)
production-monitoring.ts  ┘

advanced-cache.ts          ┐
advanced-cache-manager.ts  ├─►  src/utils/cache.ts
database-optimizer.ts (cache parts) ┘

error-monitoring.ts ┐
error-tracking.ts   ├─►  src/utils/monitoring.ts
enhanced-error-handler.ts (merge with error-handling.ts)
system-diagnostics.ts ┘

security-hardening.ts  ┐
security-middleware.ts ├─►  src/utils/security.ts
security-validation.ts ┘
```

### 4. Docs consolidation
Move into `docs/`:
- `ADMIN_TESTING_GUIDE.md`, `ADMIN_TESTING_PROCEDURES.md`, `ADMIN_WORKFLOW.md` → `docs/admin/`
- `SECURITY_IMPLEMENTATION.md` → `docs/security.md`
- `SEEDING.md` → `docs/seeding.md`

Keep `README.md` and `CHANGELOG.md` at root.

### 5. Out of scope
- No changes to `scripts/`
- No DB schema, RLS, or migration changes
- No edge function changes
- No business logic changes

### Verification
- `tsc --noEmit` clean
- Smoke routes: `/`, `/restaurants`, `/favorites`, `/admin`, `/staff`
- `rg "Enhanced(Restaurants|Favorites|Dashboard|Header)"` returns no stale imports
- `rg "performance-(monitoring|optimizer|tracker|utils)"` returns only shim files (then zero after shim removal)
