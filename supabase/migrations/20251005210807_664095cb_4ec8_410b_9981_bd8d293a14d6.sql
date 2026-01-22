-- Phase 1: Create Security Definer Functions to prevent recursive RLS issues

-- Function to check if user has specific role
CREATE OR REPLACE FUNCTION public.has_role(_customer_id uuid, _role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE customer_id = _customer_id
      AND role = _role
  )
$$;

-- Function to check if user has role group (admin, partner, restaurant_staff, customer)
CREATE OR REPLACE FUNCTION public.has_role_group(_customer_id uuid, _group_name text)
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
        WHERE customer_id = _customer_id
          AND role IN ('superadmin', 'system_admin')
      )
    WHEN _group_name = 'partner' THEN
      EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE customer_id = _customer_id
          AND role IN ('restaurant_owner', 'restaurant_manager')
      )
    WHEN _group_name = 'restaurant_staff' THEN
      EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE customer_id = _customer_id
          AND role IN ('restaurant_staff', 'inventory_manager')
      )
    WHEN _group_name = 'customer' THEN
      EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE customer_id = _customer_id
          AND role = 'customer'
      )
    ELSE false
  END
$$;

-- Function to check role hierarchy level
CREATE OR REPLACE FUNCTION public.has_role_level(_customer_id uuid, _min_level integer)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE customer_id = _customer_id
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

-- Function to get user's highest role
CREATE OR REPLACE FUNCTION public.get_user_highest_role(_customer_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.user_roles
  WHERE customer_id = _customer_id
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

-- Function to check if user can access specific restaurant
CREATE OR REPLACE FUNCTION public.can_access_restaurant(_customer_id uuid, _restaurant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.customer_id = _customer_id
      AND (
        -- Admins can access all restaurants
        ur.role IN ('superadmin', 'system_admin')
        OR
        -- Staff/owners can access their assigned restaurant
        (ur.restaurant_id = _restaurant_id)
      )
  )
$$;

-- Function to check if user can manage restaurant
CREATE OR REPLACE FUNCTION public.can_manage_restaurant(_customer_id uuid, _restaurant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.customer_id = _customer_id
      AND (
        -- Admins can manage all restaurants
        ur.role IN ('superadmin', 'system_admin')
        OR
        -- Owners and managers can manage their restaurant
        (ur.restaurant_id = _restaurant_id AND ur.role IN ('restaurant_owner', 'restaurant_manager'))
      )
  )
$$;