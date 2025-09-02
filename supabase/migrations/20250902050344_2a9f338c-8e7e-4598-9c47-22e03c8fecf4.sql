-- Fix remaining functions with missing search_path and ensure no Security Definer views remain

-- 1. Fix the authorize function with missing search_path
CREATE OR REPLACE FUNCTION public.authorize(requested_permission text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = 'public'
AS $function$
DECLARE
    user_role text;
    user_id uuid;
BEGIN
    user_id := auth.uid();
    
    IF user_id IS NULL THEN
        RETURN false;
    END IF;
    
    user_role := (
        SELECT role 
        FROM user_roles 
        WHERE user_roles.user_id = authorize.user_id 
        LIMIT 1
    );

    RETURN COALESCE(user_role IN (
        SELECT role 
        FROM roles 
        WHERE role = ANY(
            ARRAY['admin', 'staff', 'manager']
        )
    ), false);
END;
$function$;

-- 2. Fix the get_available_roles function with missing search_path
CREATE OR REPLACE FUNCTION public.get_available_roles()
 RETURNS TABLE(id bigint, role text)
 LANGUAGE sql
 STABLE
 SET search_path = 'public'
AS $function$
    SELECT id, role FROM public.roles
    ORDER BY id;
$function$;

-- 3. Double-check and fix any remaining views that might have SECURITY DEFINER
-- Drop and recreate any views that might still have SECURITY DEFINER properties

-- Check if there are any materialized views or other views with SECURITY DEFINER
-- and ensure the chefs_public view is properly configured
DROP VIEW IF EXISTS public.chefs_public CASCADE;

-- Recreate without any SECURITY DEFINER properties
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

-- Ensure proper permissions are granted
REVOKE ALL ON public.chefs_public FROM anon, authenticated;
GRANT SELECT ON public.chefs_public TO anon, authenticated;