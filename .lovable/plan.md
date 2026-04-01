

# Fix 6 Security Errors + Signup Flow

## Security Errors (single SQL migration)

### Error 1: Waitlist self-join bug
Four policies (`waitlist_select_owner_staff_admin`, `waitlist_insert_owner_staff_service`, `waitlist_update_owner_staff_admin`, `waitlist_delete_staff_admin_only`) contain `rs.restaurant_id = rs.restaurant_id` (always true). Fix: change to `rs.restaurant_id = waitlist.restaurant_id`. Also drop the older duplicate policies (`waitlist_select`, `waitlist_insert`, `waitlist_update`, `waitlist_delete`) that overlap.

### Error 2: Views exposing user data
`user_roles_unified` and `user_roles_with_customer` both have `security_invoker=on` already, but the underlying `user_roles` SELECT policy uses `can_view_all_roles()` which returns true for any restaurant staff. Fix: update `can_view_all_roles()` to only return true for admin roles (superadmin, system_admin), not restaurant_owner/manager/staff. Staff should only see their own role.

### Error 3: compliance_documents overly permissive
`compliance_documents_read` uses `USING (true)`. Fix: replace with restaurant-scoped access (owner or staff of that restaurant, or admin).

### Error 4: usage_analytics duplicate permissive policies
Two SELECT policies both use `USING (true)`. Fix: drop both, create one scoped to restaurant owner or admin.

### Error 5: special_events privilege escalation
INSERT policy allows setting `user_is_admin = true`. Fix: add `WITH CHECK` that enforces `user_is_admin = false` unless user is admin.

## Signup Flow Fix

The `handle_new_user()` function inserts `first_name` and `last_name` into profiles but never sets `full_name`. The signup form sends `full_name` in user metadata. Fix: also populate `full_name` in the INSERT.

## Implementation

**1 SQL migration** containing:

```sql
-- 1. Fix waitlist: drop old duplicates, fix self-join in 4 policies
DROP POLICY IF EXISTS "waitlist_select" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_insert" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_update" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_delete" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_select_owner_staff_admin" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_insert_owner_staff_service" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_update_owner_staff_admin" ON public.waitlist;
DROP POLICY IF EXISTS "waitlist_delete_staff_admin_only" ON public.waitlist;

-- Recreate 4 correct policies with rs.restaurant_id = waitlist.restaurant_id
-- SELECT: own entries OR admin OR staff of that restaurant
-- INSERT: admin OR staff of that restaurant
-- UPDATE: admin OR staff of that restaurant
-- DELETE: admin OR staff of that restaurant

-- 2. Fix can_view_all_roles — admin only
CREATE OR REPLACE FUNCTION public.can_view_all_roles()
  RETURNS boolean AS $$
  BEGIN
    RETURN public.is_admin();
  END;
  $$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- 3. Fix compliance_documents
DROP POLICY IF EXISTS "compliance_documents_read" ON public.compliance_documents;
CREATE POLICY "compliance_documents_read" ON public.compliance_documents
  FOR SELECT TO authenticated
  USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM restaurants r WHERE r.id = restaurant_id AND r.owner_id = auth.uid()
  ));

-- 4. Fix usage_analytics
DROP POLICY IF EXISTS "usage_analytics_read" ON public.usage_analytics;
DROP POLICY IF EXISTS "usage_analytics_select" ON public.usage_analytics;
CREATE POLICY "usage_analytics_read" ON public.usage_analytics
  FOR SELECT TO authenticated
  USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM restaurants r WHERE r.id = restaurant_id AND r.owner_id = auth.uid()
  ));

-- 5. Fix special_events privilege escalation
DROP POLICY IF EXISTS "Users can create special event requests" ON public.special_events;
CREATE POLICY "Users can create special event requests" ON public.special_events
  FOR INSERT TO authenticated
  WITH CHECK (
    (auth.uid() = user_id AND user_is_admin = false)
    OR public.is_admin()
  );

-- 6. Fix handle_new_user to populate full_name
CREATE OR REPLACE FUNCTION public.handle_new_user()
  RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
  BEGIN
    INSERT INTO public.profiles (id, email, full_name, first_name, last_name)
    VALUES (
      new.id, new.email,
      COALESCE(new.raw_user_meta_data->>'full_name',
        TRIM(COALESCE(new.raw_user_meta_data->>'first_name','') || ' ' || COALESCE(new.raw_user_meta_data->>'last_name',''))),
      COALESCE(new.raw_user_meta_data->>'first_name', new.raw_user_meta_data->>'full_name', ''),
      COALESCE(new.raw_user_meta_data->>'last_name', '')
    ) ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (new.id, 'customer')
    ON CONFLICT (user_id, role) DO NOTHING;

    INSERT INTO public.loyalty_points (user_id, points, tier)
    VALUES (new.id, 0, 'bronze')
    ON CONFLICT (user_id) DO NOTHING;

    RETURN new;
  END;
  $$;
```

No frontend code changes needed. After migration, user should test signup with a new email.

