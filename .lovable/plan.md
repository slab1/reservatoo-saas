
# Comprehensive Plan: Fix Supabase Types and Eliminate All Casting

## Executive Summary

This plan addresses **all TypeScript build errors** by creating a proper type augmentation system instead of using `(supabase as any)` casts. The approach:

1. **Create custom type extensions** for missing tables and RPC functions
2. **Standardize field naming** (user_id consistently, is_owner for ownership flags)
3. **Fix the edge function** with compatible package versions
4. **Replace invalid UI component variants**

---

## Part 1: Create Type Augmentation File

Create a new file `src/integrations/supabase/custom-types.ts` that extends the auto-generated types with missing tables, columns, and RPC functions.

### What This File Contains:

1. **Missing table definitions**: `events`, `customer_preferences`
2. **Missing columns** on existing tables: `ingredients.category`, `ingredients.max_stock`, `ingredients.is_active`, `ingredients.restaurant_id`
3. **Missing RPC function signatures**: `exec_sql`, `redeem_loyalty_reward`
4. **Field name standardization**: Ensure `user_id` is used consistently (not `customer_id`)

### Technical Approach:

```typescript
// src/integrations/supabase/custom-types.ts
import { Database as OriginalDatabase, Tables, TablesInsert, TablesUpdate } from './types';

// Extend the ingredients table with missing columns
export interface ExtendedIngredient extends Tables<'ingredients'> {
  category?: string;
  max_stock?: number;
  is_active?: boolean;
  restaurant_id?: string;
}

// Define missing tables
export interface EventsTable {
  Row: {
    id: string;
    name: string;
    description: string | null;
    event_date: string;
    // ... full definition
  };
  Insert: { ... };
  Update: { ... };
}

// Extend Database type
export interface ExtendedDatabase extends OriginalDatabase {
  public: OriginalDatabase['public'] & {
    Tables: OriginalDatabase['public']['Tables'] & {
      events: EventsTable;
      customer_preferences: CustomerPreferencesTable;
    };
    Functions: OriginalDatabase['public']['Functions'] & {
      exec_sql: {
        Args: { sql_query: string };
        Returns: any[];
      };
      redeem_loyalty_reward: {
        Args: { p_user_id: string; p_reward_id: string };
        Returns: { success: boolean; message: string; new_points_balance?: number };
      };
    };
  };
}
```

---

## Part 2: Update Supabase Client

Modify `src/integrations/supabase/client.ts` to use the extended database type.

### Changes:

```typescript
import { createClient } from '@supabase/supabase-js';
import type { ExtendedDatabase } from './custom-types';

export const supabase = createClient<ExtendedDatabase>(supabaseUrl, supabaseAnonKey);
```

---

## Part 3: Fix API Files with Proper Types

### 3.1 Loyalty API (`src/api/loyalty.ts`)

**Problem**: Uses `user_id` but database has `customer_id`

**Solution**: The database uses `customer_id`, so we need to map the API's `userId` parameter to `customer_id` in queries. Update the type file to reflect this:

```typescript
// Change from:
.eq("user_id", userId)

// To:
.eq("customer_id", userId)  // Map to correct column name
```

Also add `lifetime_points` handling since it exists in the types.

### 3.2 Inventory API (`src/api/inventory.ts`)

**Problem**: Uses columns not in generated types (`category`, `max_stock`, `is_active`, `restaurant_id`)

**Solution**: Use the extended types which include these columns. The custom-types file will define `ExtendedIngredient` with all needed properties.

### 3.3 Menu APIs (`src/api/menuCategory.ts`, `src/api/menuItem.ts`)

**Problem**: `.insert()` needs array wrapper

**Solution**: Supabase types expect arrays for insert. Wrap single objects:

```typescript
// menuCategory.ts line 41
.insert([category])

// menuItem.ts line 23  
.insert([menuItem])
```

### 3.4 Events API (`src/api/events.ts`)

**Problem**: `events` table not in generated types

**Solution**: Add `events` table definition to custom-types.ts. Then remove all `(supabase as any)` casts.

### 3.5 Customer Preferences API (`src/api/customerPreferences.ts`)

**Problem**: `customer_preferences` table not in generated types

**Solution**: Add `customer_preferences` table definition to custom-types.ts. Then remove all `(supabase as any)` casts.

---

## Part 4: Fix Admin Database Tools

### 4.1 DataExplorer, SchemaBrowser, SqlEditor

**Problem**: Dynamic table names and `exec_sql` RPC not typed

**Solution**: 

1. Add `exec_sql` to the Functions type in custom-types.ts
2. For dynamic table operations, create a typed helper function:

```typescript
// src/utils/supabase-helpers.ts
import { supabase } from '@/integrations/supabase/client';

export async function queryDynamicTable(tableName: string, options?: {
  select?: string;
  range?: [number, number];
  orderBy?: { column: string; ascending?: boolean };
}) {
  const query = supabase.from(tableName as any);
  // ... build query with options
  return query;
}
```

This centralizes the single `as any` cast needed for truly dynamic operations.

---

## Part 5: Fix Edge Function

### File: `supabase/functions/external-api/index.ts`

**Problem**: Package version conflicts between `@hono/zod-openapi@0.18.3` and `@hono/swagger-ui@0.5.0`

**Solution**: Rewrite using plain Hono without OpenAPI decorators:

```typescript
import { Hono } from "https://esm.sh/hono@4.6.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { z } from "https://esm.sh/zod@3.23.8";

type Variables = {
  key_id: string;
  user_id: string;
  scopes: string[];
};

const app = new Hono<{ Variables: Variables }>();

// CORS - use new Response for 204
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-KEY, Authorization',
};

app.options("*", () => new Response(null, { status: 204, headers: corsHeaders }));

// Middleware stores data in c.set()
app.use("/v1/*", async (c, next) => {
  // ... authentication logic ...
  c.set('key_id', keyData.id);
  c.set('user_id', keyData.user_id);
  c.set('scopes', keyData.scopes);
  await next();
});

// Standard routes
app.get("/v1/restaurants", async (c) => {
  const { data, error } = await supabaseAdmin
    .from("restaurants")
    .select("id, name, address, cuisine_type, rating")
    .limit(10);
  // ...
  return c.json(restaurants, 200);
});

// Manual OpenAPI spec
app.get("/doc", (c) => c.json(openApiSpec));

Deno.serve(app.fetch);
```

---

## Part 6: Fix Invalid UI Component Variants

### 6.1 SubscriptionPlansTable (`src/components/admin/SubscriptionPlansTable.tsx`)

**Line 286**: Change `"success"` to `"secondary"`

```typescript
<Badge variant={plan.is_active ? "secondary" : "destructive"}>
```

### 6.2 UserDetailsDialog (`src/components/admin/users/UserDetailsDialog.tsx`)

**Line 178**: Change `"success"` to `"secondary"`
**Line 261**: Change `"success"` and `"warning"` to valid variants

```typescript
// Line 178
<Badge variant={user.is_active !== false ? "secondary" : "destructive"}>

// Line 261
<Badge variant={partnerData.subscription_status === 'active' ? "secondary" : "outline"}>
```

**Line 332**: Wrap insert in array

```typescript
.insert([{ user_id: user.user_id, subscription_status: 'trialing' }])
```

### 6.3 BusinessAnalyticsDashboard (`src/components/analytics/BusinessAnalyticsDashboard.tsx`)

**Line 161**: Change `"background"` to `"secondary"`

```typescript
variant={dateRange === range ? "secondary" : "ghost"}
```

---

## Part 7: Field Naming Standardization

### Database Reality vs Code:

| Table | DB Column | Should Use |
|-------|-----------|------------|
| loyalty_points | customer_id | customer_id (match DB) |
| loyalty_points_transactions | customer_id | customer_id (match DB) |
| loyalty_redemptions | customer_id | customer_id (match DB) |
| user_favorites | user_id | user_id |
| chef_bookings | user_id | user_id |

**Decision**: Keep database columns as-is, but update API code to use correct column names. Create mapping aliases in the custom types for clarity.

### is_owner Standardization:

The `is_owner` field is computed in `useUserData.tsx` based on role:

```typescript
is_owner: userRole === 'superadmin' || userRole === 'system_admin' || userRole === 'restaurant_owner'
```

This is correct and doesn't need changes.

---

## Files to Create/Modify

| File | Action |
|------|--------|
| `src/integrations/supabase/custom-types.ts` | **CREATE** - Extended type definitions |
| `src/integrations/supabase/client.ts` | **MODIFY** - Use extended types |
| `src/utils/supabase-helpers.ts` | **CREATE** - Helper for dynamic table queries |
| `src/api/loyalty.ts` | **MODIFY** - Fix customer_id usage, remove any casts |
| `src/api/inventory.ts` | **MODIFY** - Use extended types |
| `src/api/menuCategory.ts` | **MODIFY** - Wrap insert in array |
| `src/api/menuItem.ts` | **MODIFY** - Wrap insert in array |
| `src/api/events.ts` | **MODIFY** - Remove (supabase as any) casts |
| `src/api/customerPreferences.ts` | **MODIFY** - Remove (supabase as any) casts |
| `src/components/admin/database/DataExplorer.tsx` | **MODIFY** - Use helper function |
| `src/components/admin/database/SchemaBrowser.tsx` | **MODIFY** - Use typed RPC |
| `src/components/admin/database/SqlEditor.tsx` | **MODIFY** - Use typed RPC |
| `src/components/admin/SubscriptionPlansTable.tsx` | **MODIFY** - Fix Badge variant |
| `src/components/admin/users/UserDetailsDialog.tsx` | **MODIFY** - Fix Badge variants, wrap insert |
| `src/components/analytics/BusinessAnalyticsDashboard.tsx` | **MODIFY** - Fix Button variant |
| `supabase/functions/external-api/index.ts` | **MODIFY** - Rewrite with plain Hono |

---

## Implementation Order

1. **Create custom-types.ts** - Foundation for all type fixes
2. **Update client.ts** - Switch to extended types
3. **Create supabase-helpers.ts** - Dynamic table helper
4. **Fix API files** - loyalty, inventory, menu, events, customerPreferences
5. **Fix Admin components** - DataExplorer, SchemaBrowser, SqlEditor
6. **Fix UI variants** - SubscriptionPlansTable, UserDetailsDialog, BusinessAnalyticsDashboard
7. **Rewrite edge function** - external-api with plain Hono
8. **Deploy and test** - Verify build succeeds
9. ** add proper search path to security defined
---

## Expected Outcome

After implementation:
- **Zero `(supabase as any)` casts** in application code
- **All TypeScript errors resolved**
- **Consistent field naming** documented and aligned
- **Edge function deploys successfully**
- **Build completes without errors**

