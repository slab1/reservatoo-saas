-- Migration to fix auth and user_roles pain points
-- 1. Standardize handle_new_user function
-- 2. Fix broken RPC functions that use wrong column names (user_id vs customer_id)
-- 3. Ensure all existing users have profiles and roles
-- 4. Create role audit table if missing

-- Create role_change_audit table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.role_change_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL,
  old_role text,
  new_role text,
  changed_by uuid,
  changed_at timestamp with time zone DEFAULT now(),
  reason text
);

-- Enable RLS on audit table
ALTER TABLE public.role_change_audit ENABLE ROW LEVEL SECURITY;

-- Drop existing audit policies to recreate
DROP POLICY IF EXISTS "Admins can view role audit logs" ON public.role_change_audit;

-- Fix handle_new_user to be robust and use correct column names
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER~
SET search_path = public
AS $$
BEGIN
  -- Insert into profiles table
  INSERT INTO public.profiles (id, first_name, last_name, email)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'first_name', COALESCE(new.raw_user_meta_data->>'full_name', '')),
    COALESCE(new.raw_user_meta_data->>'last_name', ''),
    new.email
  )
  ON CONFLICT (id) DO UPDATE SET
    first_name = COALESCE(EXCLUDED.first_name, profiles.first_name),
    last_name = COALESCE(EXCLUDED.last_name, profiles.last_name),
    email = COALESCE(EXCLUDED.email, profiles.email),
    updated_at = now();
  
  -- Assign default 'customer' role if no role exists
  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, 'customer')
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Initialize loyalty points for new users
  INSERT INTO public.loyalty_points (customer_id, points, tier)
  VALUES (new.id, 0, 'Bronze')
  ON CONFLICT (customer_id) DO NOTHING;
  
  RETURN new;
END;
$$;

-- Helper functions for admin checks
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('superadmin', 'system_admin', 'admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN public.is_admin();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Fix RPC functions that might be using user_id instead of customer_id
CREATE OR REPLACE FUNCTION public.get_user_role(target_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = target_user_id LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN (SELECT role FROM public.user_roles WHERE user_id = auth.uid() LIMIT 1);
END;
$$;

-- Function to get user's highest role (used in frontend)
DROP FUNCTION IF EXISTS public.get_user_highest_role(uuid);
CREATE OR REPLACE FUNCTION public.get_user_highest_role(_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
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

-- Function to check role hierarchy level (used in frontend)
DROP FUNCTION IF EXISTS public.has_role_level(uuid, integer);
CREATE OR REPLACE FUNCTION public.has_role_level(_user_id uuid, _min_level integer)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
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

CREATE OR REPLACE FUNCTION public.user_has_role(target_user_id uuid, required_role text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_role TEXT;
BEGIN
  SELECT role INTO user_role FROM public.user_roles WHERE user_id = target_user_id LIMIT 1;
  RETURN user_role = required_role OR 
         (user_role = 'superadmin') OR
         (user_role = 'system_admin' AND required_role NOT IN ('superadmin')) OR
         (user_role = 'restaurant_owner' AND required_role IN ('restaurant_manager', 'restaurant_staff', 'inventory_manager', 'customer')) OR
         (user_role = 'restaurant_manager' AND required_role IN ('restaurant_staff', 'inventory_manager', 'customer')) OR
         (user_role = 'restaurant_staff' AND required_role = 'customer');
END;
$$;

CREATE OR REPLACE FUNCTION public.can_manage_role()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    user_role text;
BEGIN
    SELECT role INTO user_role
    FROM public.user_roles
    WHERE user_id = auth.uid()
    LIMIT 1;

    RETURN user_role IN ('superadmin', 'system_admin', 'admin');
END;
$$;

CREATE OR REPLACE FUNCTION public.can_manage_role(target_role text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    user_role text;
BEGIN
    SELECT role INTO user_role
    FROM public.user_roles
    WHERE user_id = auth.uid()
    LIMIT 1;

    IF user_role = 'superadmin' THEN
        RETURN true;
    ELSIF user_role IN ('system_admin', 'admin') AND target_role NOT IN ('superadmin', 'system_admin') THEN
        RETURN true;
    ELSIF user_role = 'restaurant_owner' AND target_role IN ('restaurant_manager', 'restaurant_staff', 'inventory_manager', 'customer') THEN
        RETURN true;
    ELSE
        RETURN false;
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    current_role text;
BEGIN
    SELECT role INTO current_role
    FROM public.user_roles
    WHERE user_id = auth.uid()
    LIMIT 1;

    RETURN current_role IN ('restaurant_staff', 'restaurant_manager', 'restaurant_owner', 'system_admin', 'superadmin');
END;
$$;

CREATE OR REPLACE FUNCTION public.can_view_all_reservations()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    r text;
BEGIN
    SELECT role INTO r FROM public.user_roles WHERE user_id = auth.uid() LIMIT 1;
    RETURN r IN ('restaurant_staff', 'restaurant_manager', 'restaurant_owner', 'system_admin', 'superadmin');
END;
$$;

CREATE OR REPLACE FUNCTION public.authorize(requested_permission text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    user_role text;
BEGIN
    SELECT role INTO user_role 
    FROM public.user_roles 
    WHERE user_id = auth.uid() 
    LIMIT 1;

    RETURN COALESCE(user_role IN ('superadmin', 'system_admin', 'admin', 'restaurant_owner', 'restaurant_manager'), false);
END;
$$;

-- Fix the audit trigger function
CREATE OR REPLACE FUNCTION public.audit_role_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.role IS DISTINCT FROM NEW.role THEN
    INSERT INTO public.role_change_audit (customer_id, old_role, new_role, changed_by, reason)
    VALUES (NEW.user_id, OLD.role, NEW.role, auth.uid(), 'Role updated via application');
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO public.role_change_audit (customer_id, old_role, new_role, changed_by, reason)
    VALUES (NEW.user_id, NULL, NEW.role, auth.uid(), 'Initial role assignment');
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Ensure trigger exists
DROP TRIGGER IF EXISTS role_audit_trigger ON public.user_roles;
CREATE TRIGGER role_audit_trigger
  AFTER INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_role_changes();

-- Ensure all existing auth users have a profile and a role
DO $$
BEGIN
  -- Insert missing profiles
  INSERT INTO public.profiles (id, first_name, last_name, email)
  SELECT 
    au.id,
    COALESCE(au.raw_user_meta_data->>'first_name', ''),
    COALESCE(au.raw_user_meta_data->>'last_name', ''),
    au.email
  FROM auth.users au
  LEFT JOIN public.profiles p ON au.id = p.id
  WHERE p.id IS NULL;

  -- Insert missing roles (default to 'customer')
  INSERT INTO public.user_roles (user_id, role)
  SELECT 
    au.id,
    'customer'
  FROM auth.users au
  LEFT JOIN public.user_roles ur ON au.id = ur.user_id
  WHERE ur.user_id IS NULL;
  
  -- Insert missing loyalty points
  INSERT INTO public.loyalty_points (customer_id, points, tier)
  SELECT 
    au.id,
    0,
    'Bronze'
  FROM auth.users au
  LEFT JOIN public.loyalty_points lp ON au.id = lp.customer_id
  WHERE lp.customer_id IS NULL;
END;
$$;

-- Policies for role_change_audit
CREATE POLICY "Admins can view role audit logs"
ON public.role_change_audit
FOR SELECT
TO authenticated
USING (public.is_admin());
