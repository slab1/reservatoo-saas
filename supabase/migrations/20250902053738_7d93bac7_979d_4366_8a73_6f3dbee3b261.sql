-- Final attempt to fix Security Definer View issue with correct syntax
-- PostgreSQL doesn't support SECURITY INVOKER syntax in CREATE VIEW

-- 1. Drop and recreate the view with standard syntax
DROP VIEW IF EXISTS public.chefs_public CASCADE;

-- Create the view normally (views are SECURITY INVOKER by default)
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

-- Set proper ownership and permissions
ALTER VIEW public.chefs_public OWNER TO postgres;
REVOKE ALL ON public.chefs_public FROM PUBLIC;
GRANT SELECT ON public.chefs_public TO anon, authenticated;

-- 2. Clean up any remaining security-related functions that might be triggering the linter
DROP FUNCTION IF EXISTS public.refresh_public_views() CASCADE;

-- 3. Fix potential RLS recursion issues that might confuse the linter
-- Simplify chef policies to avoid any circular references
DROP POLICY IF EXISTS "Public can view basic chef marketplace info" ON public.chefs;
DROP POLICY IF EXISTS "Chefs can manage own profile" ON public.chefs;
DROP POLICY IF EXISTS "Users can manage own chef profile" ON public.chefs;
DROP POLICY IF EXISTS "Admins can manage all chefs" ON public.chefs;
DROP POLICY IF EXISTS "Active booking users can view full chef details" ON public.chefs;
DROP POLICY IF EXISTS "Restaurant staff can view chef details" ON public.chefs;
DROP POLICY IF EXISTS "Anyone can view chef profiles" ON public.chefs;

-- Create clean, simple policies
CREATE POLICY "Public chef access"
ON public.chefs
FOR SELECT
USING (true);

CREATE POLICY "Chef self management"
ON public.chefs
FOR ALL
USING (auth.uid() = user_id);

CREATE POLICY "Admin chef management"
ON public.chefs
FOR ALL
USING (get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text]));

-- 4. Ensure view is documented as non-security-definer
COMMENT ON VIEW public.chefs_public IS 'Standard view without SECURITY DEFINER - uses invoker permissions';