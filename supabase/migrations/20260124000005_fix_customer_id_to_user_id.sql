-- Migration to fix all occurrences of 'customer_id' being incorrectly used instead of 'user_id' in functions and RLS policies
-- This specifically targets the 'user_roles' table references.
-- We use DROP ... CASCADE to ensure we can change parameter names to _user_id for frontend compatibility.

-- 0. Drop existing functions with CASCADE to allow parameter renaming
DROP FUNCTION IF EXISTS public.has_role(uuid, text) CASCADE;
DROP FUNCTION IF EXISTS public.has_role_group(uuid, text) CASCADE;
DROP FUNCTION IF EXISTS public.has_role_level(uuid, integer) CASCADE;
DROP FUNCTION IF EXISTS public.get_user_highest_role(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.can_access_restaurant(uuid, uuid) CASCADE;
DROP FUNCTION IF EXISTS public.can_manage_restaurant(uuid, uuid) CASCADE;

-- 1. Redefine is_admin() function
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('superadmin', 'system_admin', 'admin', 'restaurant_owner', 'restaurant_manager')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 2. Redefine has_role() function
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- 3. Redefine has_role_group() function
CREATE OR REPLACE FUNCTION public.has_role_group(_user_id uuid, _group_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN _group_name = 'admin' THEN
      EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = _user_id
          AND role IN ('superadmin', 'system_admin')
      )
    WHEN _group_name = 'partner' THEN
      EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = _user_id
          AND role IN ('restaurant_owner', 'restaurant_manager')
      )
    WHEN _group_name = 'restaurant_staff' THEN
      EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = _user_id
          AND role IN ('restaurant_staff', 'inventory_manager')
      )
    WHEN _group_name = 'customer' THEN
      EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = _user_id
          AND role = 'customer'
      )
    ELSE false
  END
$$;

-- 4. Redefine has_role_level() function
CREATE OR REPLACE FUNCTION public.has_role_level(_user_id uuid, _min_level integer)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND CASE role
        WHEN 'superadmin' THEN 100
        WHEN 'system_admin' THEN 90
        WHEN 'restaurant_owner' THEN 80
        WHEN 'restaurant_manager' THEN 70
        WHEN 'inventory_manager' THEN 60
        WHEN 'restaurant_staff' THEN 50
        WHEN 'customer' THEN 10
        ELSE 0
      END >= _min_level
  )
$$;

-- 5. Redefine get_user_highest_role() function
CREATE OR REPLACE FUNCTION public.get_user_highest_role(_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.user_roles
  WHERE user_id = _user_id
  ORDER BY CASE role
    WHEN 'superadmin' THEN 100
    WHEN 'system_admin' THEN 90
    WHEN 'restaurant_owner' THEN 80
    WHEN 'restaurant_manager' THEN 70
    WHEN 'inventory_manager' THEN 60
    WHEN 'restaurant_staff' THEN 50
    WHEN 'customer' THEN 10
    ELSE 0
  END DESC
  LIMIT 1
$$;

-- 6. Redefine can_access_restaurant() function
CREATE OR REPLACE FUNCTION public.can_access_restaurant(_user_id uuid, _restaurant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = _user_id
      AND (
        -- Admins can access all restaurants
        ur.role IN ('superadmin', 'system_admin')
        OR
        -- Staff/owners can access their assigned restaurant
        (ur.restaurant_id = _restaurant_id)
      )
  )
$$;

-- 7. Redefine can_manage_restaurant() function
CREATE OR REPLACE FUNCTION public.can_manage_restaurant(_user_id uuid, _restaurant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = _user_id
      AND (
        -- Admins can manage all restaurants
        ur.role IN ('superadmin', 'system_admin')
        OR
        -- Owners and managers can manage their restaurant
        (ur.restaurant_id = _restaurant_id AND ur.role IN ('restaurant_owner', 'restaurant_manager'))
      )
  )
$$;

-- 8. Recreate RLS policies that might have been dropped by CASCADE

-- Restaurants table policies
DROP POLICY IF EXISTS "Insert restaurants" ON public.restaurants;
CREATE POLICY "Insert restaurants" ON public.restaurants
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('superadmin', 'system_admin', 'admin', 'restaurant_owner')
  )
);

DROP POLICY IF EXISTS "Delete restaurants" ON public.restaurants;
CREATE POLICY "Delete restaurants" ON public.restaurants
FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('superadmin', 'system_admin', 'admin')
  )
);

DROP POLICY IF EXISTS "View restaurants" ON public.restaurants;
CREATE POLICY "View restaurants" ON public.restaurants
FOR SELECT USING (
  is_active = true 
  OR status = 'approved'
  OR public.is_admin() 
  OR admin_id = auth.uid()
);

-- User Roles table policies
DROP POLICY IF EXISTS "user_roles_select_own" ON public.user_roles;
CREATE POLICY "user_roles_select_own" ON public.user_roles
FOR SELECT TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins can manage user_roles" ON public.user_roles;
CREATE POLICY "Admins can manage user_roles" ON public.user_roles
FOR ALL TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles" ON public.user_roles
FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can do everything on user_roles" ON public.user_roles;
CREATE POLICY "Admins can do everything on user_roles" ON public.user_roles
FOR ALL USING (public.is_admin());

-- Permissions table policies (if exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'permissions') THEN
        DROP POLICY IF EXISTS "Admins can manage permissions" ON public.permissions;
        CREATE POLICY "Admins can manage permissions" ON public.permissions
        FOR ALL USING (public.has_role(auth.uid(), 'superadmin') OR public.has_role(auth.uid(), 'system_admin'));
    END IF;
END $$;
