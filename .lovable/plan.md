

# Fix Security Issues + Rewrite Sign Up Page

## Security Findings to Fix

### 1. `combination_table_members` - unrestricted authenticated access (ERROR)
Current policies allow any authenticated user full CRUD. Must scope to restaurant owners/staff via `table_combinations` join.

### 2. `waitlist` in Realtime publication (ERROR)
Waitlist is still published to `supabase_realtime`, exposing phone numbers. Must drop it.

### 3. `regional_compliance_select` - broken NULL comparison (WARN)
Policy `regional_compliance_select` compares `tenant_id` to `NULL::uuid` which always fails. Drop this dead policy.

### 4. JWT claim-based admin checks (WARN)
Multiple tables use `auth.jwt() ->> 'user_role' = 'admin'` instead of database-backed `is_admin()`. Affected tables: `api_usage_logs`, `system_settings`, `waitlist_audit`, `regional_audit_log`, `regional_plan_pricing`, `regional_compliance`, `regional_payment_methods`, `regional_plan_features`. Replace all JWT checks with `is_admin()`.

### 5. `can_manage_target_role_impl` (WARN) - IGNORE
After review: function correctly uses `auth.uid()`, prevents self-escalation, enforces role hierarchy. No fix needed.

## Sign Up Page Rewrite

Current `SignUp.tsx` is functional but basic. Rewrite with:
- Split first name / last name fields (to match the `handle_new_user` trigger and profiles table)
- Password strength indicator (already exists as `PasswordStrengthIndicator` component but is NOT used)
- Terms of service checkbox
- Improved validation (password confirmation field)
- Better visual design with branding

## Implementation

### Step 1: Database Migration
Single SQL migration to:
- Drop 4 permissive `combination_table_members` policies, create restaurant-scoped ones
- Drop `waitlist` from `supabase_realtime`
- Drop broken `regional_compliance_select` policy
- Replace JWT-based policies on 8 tables with `is_admin()` checks (drop `tenant_*` policies and `api_usage_logs` JWT policies, recreate with `is_admin()`)

### Step 2: Rewrite `src/pages/SignUp.tsx`
- Add first name + last name fields
- Add password confirmation field
- Integrate `PasswordStrengthIndicator`
- Add terms acceptance checkbox
- Update schema validation with Zod

### Step 3: Update `src/hooks/auth/useAuthActions.tsx`
- Update signup function signature to accept `firstName` and `lastName` separately
- Pass them as `first_name` and `last_name` in auth metadata

### Step 4: Update `src/contexts/AuthContext.tsx`
- Update signup type signature

### Step 5: Delete resolved security findings

## Files Changed
- 1 SQL migration (security hardening)
- `src/pages/SignUp.tsx` (rewrite)
- `src/hooks/auth/useAuthActions.tsx` (signup signature)
- `src/contexts/AuthContext.tsx` (type update)

