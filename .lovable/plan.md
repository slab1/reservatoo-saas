

# Fix /doc (404) and API Key Generation

## Root Causes

### 1. Missing `/api-docs` route
The Swagger UI page (`src/pages/ApiDocs.tsx`) exists but is **never registered in the router** (`src/App.tsx`). Navigating to `/api-docs` hits the `*` catch-all and shows 404. The edge function's `/doc` endpoint works fine (confirmed with live test returning 200).

### 2. API Key generation
The database function `create_api_key` and its chain (`create_api_key_legacy_v2`) are properly set up. The most likely issue is that the user may not be authenticated when attempting to generate keys (the function uses `auth.uid()`), or there could be a frontend error not captured in logs. The `ApiKeyManager` component's RPC call signature matches the DB function correctly.

## Fix Plan

### Step 1: Add `/api-docs` route to App.tsx
- Add lazy import for `ApiDocs` page
- Register `<Route path="/api-docs" element={<ApiDocs />} />`

### Step 2: Add auth guard to API Key Manager
- Show a clear message in `ApiKeyManager` when the user is not logged in, instead of silently failing on RPC calls
- Add error handling that catches auth-related errors specifically

### Step 3: Redeploy edge function
- Trigger a redeployment to ensure the latest code is live (confirmed working via curl, but redeploy for consistency)

## Files Changed
- `src/App.tsx` — add `/api-docs` route
- `src/components/developer/ApiKeyManager.tsx` — add auth check with login prompt

## Technical Details
- The edge function `/doc` endpoint returns 200 with valid OpenAPI 3.0 spec (verified)
- The `create_api_key` RPC returns `TABLE(api_key text, key_id uuid)` matching frontend expectations
- `api_keys` table has all required columns including `allowed_ips`, `scopes`, `monthly_quota`

