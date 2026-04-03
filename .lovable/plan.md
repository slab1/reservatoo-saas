

# Make API & Swagger Docs Work Perfectly

## Issues Found

### Critical (API is broken)
1. **Edge function SELECT references `allowed_ips`** — column doesn't exist in `api_keys` table. Every authenticated API call fails because PostgREST rejects the query.

### Missing Endpoints (edge function vs docs mismatch)
2. **No `/v1/health` endpoint** — referenced in Quick Start, ApiDocsPanel, and code samples but not implemented in the edge function.
3. **No `/v1/reservations` endpoints** — GET and POST listed in ApiDocsPanel but missing from edge function.
4. **No `/v1/tables` endpoint** — GET listed in ApiDocsPanel but missing from edge function.

### Swagger/OpenAPI gaps
5. **No security scheme** — The OpenAPI spec has no `securitySchemes` definition for `X-API-KEY`, so Swagger UI doesn't show the Authorize button for testing.
6. **No tags** — Endpoints aren't grouped by tag in the OpenAPI spec.

## Plan

### Step 1: Add `allowed_ips` column (SQL migration)
```sql
ALTER TABLE public.api_keys ADD COLUMN IF NOT EXISTS allowed_ips text[];
```

### Step 2: Rewrite `supabase/functions/external-api/index.ts`
Add the missing endpoints and fix the OpenAPI spec:

- **GET /v1/health** — returns `{ status, version, timestamp }` (no auth required, skip middleware)
- **GET /v1/reservations** — query reservations by `restaurant_id`, `date`, `status` with pagination; scoped to the API key owner's restaurants
- **POST /v1/reservations** — create a reservation with `restaurant_id`, `guest_name`, `party_size`, `date`, `time`
- **GET /v1/tables** — query tables by `location_id`
- **Add OpenAPI security scheme** for `X-API-KEY` header auth
- **Add tags** to group endpoints (Health, Restaurants, Reservations, Tables)
- Move health endpoint outside the `/v1/*` auth middleware path, or add a bypass

### Step 3: Update `ApiDocsPanel.tsx`
- Align response examples with actual edge function response shapes
- Ensure path params use `{id}` format matching OpenAPI spec (currently uses `:id`)

### Step 4: Update `ApiDocs.tsx` (Swagger page)
- Add `requestInterceptor` to SwaggerUI to inject `X-API-KEY` header properly via the Authorize dialog

## Files Changed
- 1 SQL migration (add `allowed_ips`)
- `supabase/functions/external-api/index.ts` (add 4 endpoints + security scheme)
- `src/components/developer/ApiDocsPanel.tsx` (align with real API)
- `src/pages/ApiDocs.tsx` (minor Swagger config fix)

