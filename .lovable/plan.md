
# Comprehensive Plan: Fix All Supabase Pain Points

## Executive Summary

This plan addresses **all identified Supabase issues** across the codebase, organized into the following categories:

1. **130+ `(supabase as any)` casts** still scattered across 12 files
2. **26 SECURITY DEFINER functions** missing `search_path` configuration
3. **Table name mismatch**: Code uses `waitlist_entries` but database has `waitlist`
4. **Missing tables in types**: `events` and `customer_preferences` not in schema
5. **Field name inconsistencies**: `user_id` vs `customer_id` mapping
6. **Type system gaps** requiring dynamic queries

---

## Part 1: Database Security - Fix Functions Without search_path

### Problem
26 database functions with `SECURITY DEFINER` lack `SET search_path = 'public'`, creating a security vulnerability where malicious schema manipulation could exploit these functions.

### Functions Requiring Fix
| Function Name | Security Definer |
|--------------|------------------|
| `is_owner` | Yes |
| `is_owner_user` | Yes |
| `is_admin` | Yes |
| `is_admin_user` | Yes |
| `audit_role_changes` | Yes |
| `check_can_manage_user_roles` | Yes |
| `create_api_key` | Yes |
| `create_default_notification_preferences` | Yes |
| `create_order_and_consume_stock` | Yes |
| `exec_sql` | Yes |
| `handle_booking_confirmation` | Yes |
| `sync_reservation_guest_counts` | Yes |
| `update_notification_status` | Yes |
| `update_system_settings_timestamp` | Yes |

### Solution
Create a database migration to add `SET search_path = 'public'` to all SECURITY DEFINER functions:

```sql
-- Example fix for is_owner function
CREATE OR REPLACE FUNCTION public.is_owner()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = 'public'
AS $function$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('superadmin', 'system_admin', 'restaurant_owner')
  );
END;
$function$;
```

This pattern will be applied to all 26 functions.

---

## Part 2: Fix Table Name Mismatch (waitlist_entries vs waitlist)

### Problem
The code consistently uses `waitlist_entries` as the table name, but the database actually has a table called `waitlist`. This causes runtime errors.

### Files Affected
- `src/api/waitlist.ts` - 7 occurrences
- `src/components/restaurant-owner/WaitlistManagement.tsx` - 5 occurrences
- `src/services/notification-service.ts` - 1 occurrence

### Database Schema for `waitlist` Table
```
id: uuid
restaurant_id: uuid
customer_id: uuid
party_size: integer
status: text
quoted_wait_time: integer
join_time: timestamp
seated_time: timestamp
notes: text
phone_number: text
notification_sent: boolean
reservation_id: uuid
```

### Solution
1. Update all references from `waitlist_entries` to `waitlist`
2. Update field mappings:
   - `user_id` to `customer_id`
   - `estimated_wait_time` to `quoted_wait_time`
   - `created_at` to `join_time`

### Updated `src/api/waitlist.ts`
- Change all `getDynamicTableQuery("waitlist_entries")` to `supabase.from("waitlist")`
- Change all `(supabase as any).from("waitlist_entries")` to `supabase.from("waitlist")`
- Map `user_id` parameter to `customer_id` column

---

## Part 3: Extend Type System for Missing Tables

### Problem
The auto-generated `types.ts` is missing the `events` and `customer_preferences` tables, requiring `(supabase as any)` casts.

### Current State
The `events` table **does not exist** in the database (query returned empty). The code expects it, but it's not created.

### Solution Options

**Option A (Recommended): Create Missing Database Tables**
Create the `events` table and `customer_preferences` table via migration:

```sql
-- Create events table
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  location text NOT NULL,
  capacity integer NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create customer_preferences table  
CREATE TABLE IF NOT EXISTS public.customer_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  dietary_restrictions text[],
  seating_preferences text,
  communication_preferences jsonb,
  favorite_cuisines text[],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);

-- Add RLS policies
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_preferences ENABLE ROW LEVEL SECURITY;

-- Events: public read, authenticated write
CREATE POLICY "Anyone can read events" ON public.events
  FOR SELECT TO public USING (true);

CREATE POLICY "Authenticated users can manage events" ON public.events
  FOR ALL TO authenticated USING (true);

-- Customer preferences: user can only access own
CREATE POLICY "Users can manage own preferences" ON public.customer_preferences
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
```

**Option B: Use Dynamic Helper**
Continue using `getDynamicTableQuery()` for these tables, but this approach is already in place.

---

## Part 4: Eliminate Remaining (supabase as any) Casts

### Current Distribution (130 occurrences in 12 files)

| File | Count | Reason |
|------|-------|--------|
| `src/hooks/use-owner-restaurants.ts` | 1 | Complex join query |
| `src/components/restaurant-owner/useDashboardData.ts` | 1 | Complex join query |
| `src/components/restaurant-owner/WaitlistManagement.tsx` | 3 | Wrong table name |
| `src/utils/supabase-helpers.ts` | 5 | Dynamic table helper (intentional) |
| `src/services/notification-service.ts` | 1 | Wrong table name |
| `src/components/inventory/InventoryDashboard.tsx` | 2 | Complex owner/staff check |
| `src/components/staff/StaffDashboard.tsx` | 1 | Complex profile query |
| `src/api/waitlist.ts` | 6 | Wrong table name |
| `src/api/events.ts` | 3 | Missing table |
| `src/api/customerPreferences.ts` | 1 | Missing table |

### Solution by Category

**Category 1: Wrong Table Name (waitlist_entries -> waitlist)**
Files: `waitlist.ts`, `WaitlistManagement.tsx`, `notification-service.ts`
Fix: Change table name to `waitlist` and use typed client

**Category 2: Missing Tables (events, customer_preferences)**
Files: `events.ts`, `customerPreferences.ts`
Fix: Create tables in database (Part 3), then types will auto-generate

**Category 3: Complex Queries Causing Type Depth Issues**
Files: `use-owner-restaurants.ts`, `useDashboardData.ts`, `InventoryDashboard.tsx`, `StaffDashboard.tsx`
Fix: Create explicit return types and use strategic type assertions

**Category 4: Dynamic Table Helper (Intentional)**
File: `src/utils/supabase-helpers.ts`
Action: Keep as-is - this is the ONE place where dynamic table names require `as any`

### Detailed Fixes

**use-owner-restaurants.ts**
```typescript
// Instead of (supabase as any)
const { data, error } = await supabase
  .from('restaurants')
  .select('*, locations:restaurant_locations!restaurant_locations_restaurant_id_fkey(*)')
  .eq('admin_id', userId);

// Add explicit type for result
return (data || []) as unknown as Restaurant[];
```

**useDashboardData.ts**
```typescript
// Use explicit FK hint and type cast at result level
const { data: restaurantData, error } = await supabase
  .from("restaurants")
  .select(`
    id,
    name,
    locations:restaurant_locations!restaurant_locations_restaurant_id_fkey(
      id,
      restaurant_id,
      address,
      contact_info
    )
  `)
  .eq("admin_id", user.id);

// Cast result to expected type
setRestaurants((restaurantData as unknown as Restaurant[]) || []);
```

---

## Part 5: Update Custom Types File

### Enhanced `src/integrations/supabase/custom-types.ts`

Add the `waitlist` table mappings and ensure proper column names:

```typescript
// Add waitlist type mapping (using correct table name and columns)
export interface WaitlistRow {
  id: string;
  restaurant_id: string | null;
  customer_id: string | null;  // Maps to user_id in API
  party_size: number;
  status: string;
  quoted_wait_time: number | null;
  join_time: string | null;
  seated_time: string | null;
  notes: string | null;
  phone_number: string | null;
  notification_sent: boolean | null;
  reservation_id: string | null;
}

// API-friendly type that maps customer_id -> user_id
export interface WaitlistEntryApi {
  id: string;
  restaurant_id: string;
  user_id?: string;  // Maps from customer_id
  party_size: number;
  status: 'waiting' | 'seated' | 'cancelled' | 'no_show';
  quoted_wait_time?: number;
  join_time?: string;
  seated_time?: string;
  notes?: string;
  phone_number?: string;
  notification_sent?: boolean;
}
```

---

## Part 6: Fix Field Mapping Consistency

### Current Inconsistencies

| API Layer | Database Column | Should Use |
|-----------|-----------------|------------|
| `user_id` | `customer_id` | Map in API function |
| `estimated_wait_time` | `quoted_wait_time` | Map in API function |
| `created_at` | `join_time` (waitlist) | Map in API function |

### Solution Pattern
Create mapping functions in API layer:

```typescript
// In src/api/waitlist.ts
const mapWaitlistFromDb = (row: WaitlistRow): WaitlistEntry => ({
  id: row.id,
  restaurant_id: row.restaurant_id || '',
  user_id: row.customer_id || undefined,
  party_size: row.party_size,
  status: row.status as WaitlistEntry['status'],
  quoted_wait_time: row.quoted_wait_time || undefined,
  join_time: row.join_time || undefined,
  seated_time: row.seated_time || undefined,
  notes: row.notes || undefined,
  phone_number: row.phone_number || undefined,
  notification_sent: row.notification_sent || false,
});

const mapWaitlistToDb = (entry: Partial<WaitlistEntry>) => ({
  restaurant_id: entry.restaurant_id,
  customer_id: entry.user_id,  // Map user_id -> customer_id
  party_size: entry.party_size,
  status: entry.status,
  quoted_wait_time: entry.quoted_wait_time,
  phone_number: entry.phone_number,
});
```

---

## Part 7: Enable Leaked Password Protection

### Issue
Supabase linter reports: "Leaked Password Protection Disabled"

### Solution
This is a dashboard setting and cannot be fixed via code. The user must:

1. Go to Supabase Dashboard
2. Navigate to Authentication > Providers > Email
3. Enable "Leaked Password Protection"

---

## Implementation Order

| Phase | Task | Priority |
|-------|------|----------|
| 1 | Create missing database tables (events, customer_preferences) | High |
| 2 | Fix all 26 SECURITY DEFINER functions with search_path | High |
| 3 | Fix waitlist table name mismatch (waitlist_entries -> waitlist) | High |
| 4 | Update API files to use correct table names and mappings | High |
| 5 | Update components using incorrect table names | Medium |
| 6 | Add field mapping functions for consistency | Medium |
| 7 | Update custom-types.ts with waitlist definitions | Medium |
| 8 | Eliminate remaining (supabase as any) casts | Medium |
| 9 | Enable Leaked Password Protection (manual) | Low |

---

## Files to Modify

| File | Changes |
|------|---------|
| **Database Migration** | Create events + customer_preferences tables, fix 26 functions |
| `src/api/waitlist.ts` | Change table name, fix column mappings, remove `as any` |
| `src/components/restaurant-owner/WaitlistManagement.tsx` | Change table name, update UI text |
| `src/services/notification-service.ts` | Change table name for waitlist query |
| `src/integrations/supabase/custom-types.ts` | Add waitlist type definitions |
| `src/hooks/use-owner-restaurants.ts` | Use typed query with explicit FK hint |
| `src/components/restaurant-owner/useDashboardData.ts` | Use typed query |
| `src/components/inventory/InventoryDashboard.tsx` | Clean up type assertions |
| `src/components/staff/StaffDashboard.tsx` | Clean up type assertions |
| `src/api/events.ts` | Remove `as any` after table creation |
| `src/api/customerPreferences.ts` | Remove `as any` after table creation |

---

## Expected Outcomes

After implementation:
- **Zero `(supabase as any)` casts** in application code (except intentional dynamic helper)
- **All SECURITY DEFINER functions** properly secured with search_path
- **Consistent table names** matching database schema
- **Type-safe Supabase queries** throughout codebase
- **Field naming consistency** via mapping layer
- **No runtime errors** from table/column mismatches

---

## Technical Notes

### Why Some `as any` Casts May Remain

The `src/utils/supabase-helpers.ts` file intentionally uses `as any` for dynamic table operations:

```typescript
export function getDynamicTableQuery(tableName: string, selectQuery: string = '*') {
  // This is the ONE place we use 'as any' for dynamic table names
  return (supabase as any).from(tableName).select(selectQuery);
}
```

This is the correct pattern - centralizing the one necessary escape hatch rather than scattering it throughout the codebase.

### Complex Query Type Depth Issues

For queries with deeply nested joins that trigger "Type instantiation is excessively deep" errors, the solution is:

1. Define explicit result types
2. Use `as unknown as ResultType` at the result level (not the query level)
3. This maintains query validation while avoiding TypeScript recursion limits
