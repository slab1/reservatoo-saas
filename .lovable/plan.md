

# Fix `user_id` Standardization, Signup Errors, and Table Relationships

## Critical Issue: Signup Fails

The `handle_new_user` trigger function inserts into `loyalty_points` using `customer_id` — but the column was renamed to `user_id`. This causes every signup to fail silently.

```sql
-- Current (broken):
INSERT INTO public.loyalty_points (customer_id, points, tier) ...
ON CONFLICT (customer_id) DO NOTHING;

-- DB column is actually: user_id
```

## All Issues Found

### 1. Fix `handle_new_user` trigger (SIGNUP BLOCKER)
Update the trigger to use `user_id` instead of `customer_id` for the `loyalty_points` insert.

### 2. Fix FK alias mismatch in reservation queries
The code uses `profiles!fk_reservations_customer_profile` but the actual FK constraint is `fk_reservations_user_profile`. Affects 5 files, ~10 occurrences:
- `src/api/reservation/queries.ts` (3 functions)
- `src/api/reservation/mutations.ts` (3 functions)
- `src/pages/StaffDashboard.tsx` (2 queries)
- `src/services/notification-service.ts` (2 queries)

### 3. Fix `customer_id` → `user_id` in code queries
- `src/hooks/use-optimized-query.ts` line 169: `.eq('customer_id', userId)` → `.eq('user_id', userId)`
- `supabase/functions/create-payment-intent/index.ts` line 82: `.eq('customer_id', user.id)` → `.eq('user_id', user.id)`

### 4. Remove duplicate FK on reservations
Drop `fk_reservations_restaurant_id` (duplicate of `fk_reservations_restaurant`), both referencing `restaurants(id)`.

### 5. Clean up redundant unique constraints on `user_roles`
Has 3 overlapping unique constraints: `user_roles_customer_id_key(user_id)`, `unique_customer_role(user_id, role)`, `user_roles_customer_role_key(user_id, role)`. Drop the duplicates, keep one of each pattern.

## Files Changed

| File | Change |
|------|--------|
| **SQL Migration** | Fix `handle_new_user`, drop duplicate FK, clean constraints |
| `src/api/reservation/queries.ts` | `fk_reservations_customer_profile` → `fk_reservations_user_profile` |
| `src/api/reservation/mutations.ts` | Same FK rename |
| `src/pages/StaffDashboard.tsx` | Same FK rename |
| `src/services/notification-service.ts` | Same FK rename |
| `src/hooks/use-optimized-query.ts` | `customer_id` → `user_id` |
| `supabase/functions/create-payment-intent/index.ts` | `customer_id` → `user_id` |

