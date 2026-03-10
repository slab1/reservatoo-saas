

# Fix Unmatched Column References

## Problem Summary

The codebase uses `admin_id` extensively, but the actual database columns are different:

| Table | Code uses | DB actually has |
|-------|-----------|-----------------|
| `restaurants` | `admin_id` | `admin_id` AND `owner_id` (RLS policies use `owner_id`) |
| `restaurant_locations` | `admin_id` | NO `admin_id` column (has `owner_id`) |

Additionally, RLS policies on `restaurants` use `owner_id` for ownership checks, while the code writes to `admin_id`. This means ownership-based RLS policies silently fail -- owners can't manage their own restaurants because the policies check `owner_id` but the code sets `admin_id`.

## Fix Strategy

**Standardize on `admin_id`** for the `restaurants` table (it already exists and the code is built around it). Update RLS policies and DB functions to also check `admin_id`.

For `restaurant_locations`, the code incorrectly uses `admin_id` which doesn't exist -- fix code to use `owner_id`.

### 1. SQL Migration

- Update RLS policies on `restaurants` to check BOTH `admin_id` and `owner_id` (for backward compat with existing data):
  - `restaurants_admin_manage`: `(admin_id = auth.uid() OR owner_id = auth.uid() OR is_admin_user())`
  - `Owners can manage their own restaurants`: `(admin_id = auth.uid() OR owner_id = auth.uid())`
  - Same for `View restaurants`, `Update restaurants`
- Update `is_restaurant_owner()` function to check both columns
- Update `notify_restaurant_owner()` to check both columns
- Add a trigger to keep `admin_id` and `owner_id` in sync on `restaurants` (when one is set, copy to the other)

### 2. Code Fixes (6 files)

**`src/components/restaurant-registration/RestaurantRegistrationForm.tsx`**
- Line 340: `.eq('admin_id', user.id)` on `restaurant_locations` -- change to `.eq('owner_id', user.id)`
- Line 524: `admin_id: user.id` in location insert -- change to `owner_id: user.id`

**`src/hooks/use-owner-restaurants.ts`**
- Line 29: `.eq('admin_id', userId)` -- keep as-is (restaurants table has admin_id)

**`src/components/inventory/InventoryDashboard.tsx`**
- Line 74: `.eq('admin_id', user.id)` -- keep as-is (restaurants table)

**`src/components/restaurant-owner/useDashboardData.ts`**
- Line 68: `.eq("admin_id", user.id)` -- keep as-is (restaurants table)

**`src/api/restaurant/optimized.ts`**
- Line 25: `admin_id: item.admin_id || ''` -- keep as-is (restaurants table has admin_id)

**`src/components/admin/RestaurantForm.tsx`**
- Line 112: `admin_id: adminId` -- keep as-is (restaurants table)

### 3. Summary of Changes

| Scope | What changes |
|-------|-------------|
| **SQL Migration** | Update 5 RLS policies + 2 functions to check both `admin_id` and `owner_id`; add sync trigger |
| **RestaurantRegistrationForm.tsx** | Fix 2 references from `admin_id` to `owner_id` for `restaurant_locations` table |
| No other code files need changes | `restaurants` table queries correctly use `admin_id` which exists |

