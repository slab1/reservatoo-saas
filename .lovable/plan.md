

# Fix All Security Errors

Three issues flagged by the security scanner:

## 1. Security Definer View — `user_roles_with_customer` (ERROR)

The view `user_roles_with_customer` lacks the `security_invoker = on` option, meaning it runs with the **creator's** permissions instead of the querying user's. All other views already have `security_invoker=on`.

**Fix**: Recreate the view with `security_invoker = on`.

## 2. Permissive RLS Policy on `events` table (WARN)

The policy `Authenticated users can manage events` uses `USING (true) WITH CHECK (true)` for ALL operations, meaning any authenticated user can insert, update, and delete any event. This should be restricted to admins/owners.

**Fix**: Drop the overly permissive policy and replace with role-restricted policies:
- **INSERT/UPDATE/DELETE**: Only users with admin or partner roles (via `has_role_group()`)
- Keep the existing `Anyone can read events` SELECT policy as-is (public read is fine)

## 3. Leaked Password Protection Disabled (WARN)

This is a **manual dashboard setting** — cannot be fixed via code. You need to enable it in Supabase Dashboard → Authentication → Settings → Leaked Password Protection.

## Migration SQL (items 1 & 2)

```sql
-- Fix 1: Recreate user_roles_with_customer as security invoker
DROP VIEW IF EXISTS public.user_roles_with_customer;
CREATE VIEW public.user_roles_with_customer
WITH (security_invoker = on) AS
SELECT ur.id, ur.user_id, ur.role, ur.restaurant_id,
       ur.assigned_by, ur.created_at,
       p.full_name, p.email, p.avatar_url
FROM user_roles ur
LEFT JOIN profiles p ON ur.user_id = p.id;

-- Fix 2: Replace permissive events policy
DROP POLICY IF EXISTS "Authenticated users can manage events" ON public.events;

CREATE POLICY "Admins and partners can manage events"
ON public.events
FOR ALL
TO authenticated
USING (public.has_role_group(auth.uid(), 'admin') OR public.has_role_group(auth.uid(), 'partner'))
WITH CHECK (public.has_role_group(auth.uid(), 'admin') OR public.has_role_group(auth.uid(), 'partner'));
```

No frontend code changes required.

