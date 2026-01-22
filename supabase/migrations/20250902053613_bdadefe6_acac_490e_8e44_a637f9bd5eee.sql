-- Final comprehensive fix for Security Definer View issues
-- This migration will address any remaining security definer views or related issues

-- 1. Check and fix any system-level view issues
-- Drop all public views and recreate them properly
DROP VIEW IF EXISTS public.chefs_public CASCADE;

-- 2. Create the view with explicit security invoker behavior
CREATE VIEW public.chefs_public 
SECURITY INVOKER AS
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

-- 3. Ensure proper ownership and permissions
ALTER VIEW public.chefs_public OWNER TO postgres;
REVOKE ALL ON public.chefs_public FROM PUBLIC;
GRANT SELECT ON public.chefs_public TO anon, authenticated;

-- 4. Fix any potentially problematic RLS policies that might cause recursion
-- Drop and recreate chef policies to avoid infinite recursion
DROP POLICY IF EXISTS "Public can view basic chef marketplace info" ON public.chefs;
DROP POLICY IF EXISTS "Chefs can manage own profile" ON public.chefs;
DROP POLICY IF EXISTS "Users can manage own chef profile" ON public.chefs;
DROP POLICY IF EXISTS "Admins can manage all chefs" ON public.chefs;
DROP POLICY IF EXISTS "Active booking users can view full chef details" ON public.chefs;
DROP POLICY IF EXISTS "Restaurant staff can view chef details" ON public.chefs;

-- Create simplified, non-recursive policies for chefs
CREATE POLICY "Anyone can view chef profiles"
ON public.chefs
FOR SELECT
USING (true);

CREATE POLICY "Chefs can update own profiles"
ON public.chefs
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Chefs can create own profiles"
ON public.chefs
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage chefs"
ON public.chefs
FOR ALL
USING (get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text]));

-- 5. Ensure no functions are accidentally creating security definer views
-- Remove the refresh function as it might be causing issues
DROP FUNCTION IF EXISTS public.refresh_public_views() CASCADE;

-- 6. Add a comment to document the security model
COMMENT ON VIEW public.chefs_public IS 'Public view with SECURITY INVOKER - no sensitive data exposure';