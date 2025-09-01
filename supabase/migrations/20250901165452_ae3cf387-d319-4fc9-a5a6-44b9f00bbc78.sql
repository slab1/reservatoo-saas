-- Fix all database security issues and warnings

-- 1. Fix Function Search Path Mutable warnings by adding SET search_path = public to functions
CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = 'public'
AS $function$
  SELECT role FROM public.user_roles WHERE user_id = $1 LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.can_manage_role(manager_role text, target_role text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = 'public'
AS $function$
BEGIN
    -- Superadmins can manage ALL roles (including other superadmins)
    IF manager_role = 'superadmin' THEN
        RETURN true;
    END IF;
    
    -- Admins can manage managers, staff, and users (but not superadmins or other admins)
    IF manager_role = 'admin' THEN
        RETURN target_role IN ('manager', 'staff', 'user');
    END IF;
    
    -- Managers can manage staff and users
    IF manager_role = 'manager' THEN
        RETURN target_role IN ('staff', 'user');
    END IF;
    
    -- Staff and users cannot manage any roles
    RETURN false;
END;
$function$;

CREATE OR REPLACE FUNCTION public.user_has_role(user_id bigint, role_name text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = 'public'
AS $function$
DECLARE
    user_role text;
BEGIN
    SELECT role INTO user_role FROM public.user_roles WHERE user_id = user_id;
    RETURN user_role = role_name OR 
           (user_role = 'admin' AND role_name IN ('manager', 'staff', 'user')) OR
           (user_role = 'manager' AND role_name IN ('staff', 'user')) OR
           (user_role = 'staff' AND role_name = 'user');
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_user_role()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = 'public'
AS $function$
BEGIN
  RETURN (SELECT role FROM public.user_roles WHERE user_id = auth.uid());
END;
$function$;

CREATE OR REPLACE FUNCTION public.can_manage_role()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = 'public'
AS $function$
DECLARE
    current_user_id uuid;
    user_role text;
BEGIN
    -- Get the current user's ID from the session
    SELECT auth.uid() INTO current_user_id;

    -- Get the user's role
    SELECT role INTO user_role
    FROM public.user_roles
    WHERE user_id = current_user_id;

    -- Check if the user has a role that allows managing roles
    IF user_role IN ('superadmin', 'admin') THEN
        RETURN true;
    ELSE
        RETURN false;
    END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.can_manage_role(target_role text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = 'public'
AS $function$
DECLARE
    current_user_id uuid;
    user_role text;
BEGIN
    -- Get the current user's ID from the session
    SELECT auth.uid() INTO current_user_id;

    -- Get the user's role
    SELECT role INTO user_role
    FROM public.user_roles
    WHERE user_id = current_user_id;

    -- Check if the user has a role that allows managing the target role
    IF user_role = 'superadmin' THEN
        RETURN true;
    ELSIF user_role = 'admin' AND target_role IN ('manager', 'staff', 'user') THEN
        RETURN true;
    ELSIF user_role = 'manager' AND target_role IN ('staff', 'user') THEN
        RETURN true;
    ELSE
        RETURN false;
    END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.user_has_role(user_id uuid, required_role text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = 'public'
AS $function$
DECLARE
  user_role TEXT;
BEGIN
  SELECT role INTO user_role FROM public.user_roles WHERE user_id = $1;
  RETURN user_role = $2 OR 
         (user_role = 'admin' AND $2 IN ('manager', 'staff', 'user')) OR
         (user_role = 'manager' AND $2 IN ('staff', 'user')) OR
         (user_role = 'staff' AND $2 = 'user');
END;
$function$;

CREATE OR REPLACE FUNCTION public.has_menu_category_permission()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = 'public'
AS $function$
DECLARE
    current_role text;
BEGIN
    SELECT role INTO current_role
    FROM public.user_roles
    WHERE user_id = auth.uid();

    RETURN current_role IN ('staff', 'admin', 'superadmin');
END;
$function$;

-- 2. Fix exposed restaurant partner data by adding proper RLS policies
-- Drop existing policies that allow public access
DROP POLICY IF EXISTS "Anyone can view restaurant partners" ON public.restaurant_partners;

-- Add secure RLS policies for restaurant_partners
CREATE POLICY "Partners can view own data"
ON public.restaurant_partners
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Partners can update own data"
ON public.restaurant_partners
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Partners can create own data"
ON public.restaurant_partners
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all partner data"
ON public.restaurant_partners
FOR ALL
USING (get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text]));

-- 3. Secure restaurant_locations table by removing public read access
-- Drop any public access policies
DROP POLICY IF EXISTS "Anyone can view restaurant locations" ON public.restaurant_locations;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.restaurant_locations;

-- Add secure policy for restaurant locations
CREATE POLICY "Authenticated users can view restaurant locations"
ON public.restaurant_locations
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- 4. Secure marketing_subscribers table
-- Add RLS policy to prevent public read access to subscriber data
CREATE POLICY "Authenticated users only can view subscribers"
ON public.marketing_subscribers
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- 5. Fix any tables with RLS enabled but no policies
-- Enable RLS on any missing tables and add basic policies
ALTER TABLE public.subscription_features ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage subscription features"
ON public.subscription_features
FOR ALL
USING (get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text]));

CREATE POLICY "Anyone can view subscription features"
ON public.subscription_features
FOR SELECT
USING (true);

-- 6. Drop and recreate any security definer views without security definer
DROP VIEW IF EXISTS public.chefs_public CASCADE;

-- Create a regular view without SECURITY DEFINER
CREATE VIEW public.chefs_public AS
SELECT 
    id,
    name,
    specialty,
    years_experience,
    image,
    bio,
    signature_dishes,
    languages,
    created_at,
    updated_at,
    location as general_location
FROM public.chefs;

-- Grant select permissions to anon and authenticated users
GRANT SELECT ON public.chefs_public TO anon, authenticated;