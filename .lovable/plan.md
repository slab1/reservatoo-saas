

# Fix Signup: Drop Broken `enforce_user_role` Trigger

## Root Cause

The auth logs show: `record "new" has no field "user_id"`. This comes from the `enforce_user_role` trigger on `auth.users`, which references `NEW.user_id` — but `auth.users` uses `id`, not `user_id`.

Additionally, this trigger is **redundant** — the `handle_new_user` trigger already assigns the default `customer` role correctly using `NEW.id`.

The broken trigger also has other issues:
- Inserts `role_id = 7` (an integer) into a `text` column
- References columns (`role_id`, `assigned_by`) from an older schema design

## Fix

**Single SQL migration**: Drop the `enforce_user_role` trigger and its function. The existing `handle_new_user` trigger already handles default role assignment correctly.

```sql
DROP TRIGGER IF EXISTS ensure_user_role ON auth.users;
DROP FUNCTION IF EXISTS public.enforce_user_role();
```

No code changes needed.

