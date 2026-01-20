
-- Migration to add account status and last login to profiles
-- This enhances user management capabilities in the admin dashboard

-- 1. Add columns to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ;

-- 2. Add comments for clarity
COMMENT ON COLUMN public.profiles.is_active IS 'Whether the user account is active or deactivated';
COMMENT ON COLUMN public.profiles.last_login IS 'The timestamp of the user''s last successful login';

-- 3. Update the user_roles_unified view if it exists to include the active status
-- This helps the admin dashboard see the status in one query
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_views WHERE viewname = 'user_roles_unified') THEN
        CREATE OR REPLACE VIEW public.user_roles_unified AS
        SELECT 
            ur.id,
            ur.user_id,
            ur.role,
            ur.role_id,
            ur.restaurant_id,
            ur.created_at,
            ur.updated_at,
            p.first_name,
            p.last_name,
            p.email,
            p.is_active,
            p.last_login
        FROM public.user_roles ur
        JOIN public.profiles p ON ur.user_id = p.id;
    END IF;
END $$;
