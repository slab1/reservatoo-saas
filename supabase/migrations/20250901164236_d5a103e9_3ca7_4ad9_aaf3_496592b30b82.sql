-- Fix security issues from the previous migration
-- Fix the log_chef_access function to have a secure search path
CREATE OR REPLACE FUNCTION public.log_chef_access()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Only log if accessing sensitive data or making changes
    IF TG_OP IN ('UPDATE', 'DELETE') THEN
        INSERT INTO public.chef_access_logs (
            chef_id, 
            accessed_by, 
            access_type,
            ip_address,
            created_at
        ) VALUES (
            CASE 
                WHEN TG_OP = 'DELETE' THEN OLD.id
                ELSE NEW.id
            END,
            auth.uid(),
            LOWER(TG_OP),
            inet_client_addr(),
            now()
        );
    END IF;
    
    RETURN CASE 
        WHEN TG_OP = 'DELETE' THEN OLD 
        ELSE NEW 
    END;
END;
$$;

-- Recreate the chefs_public view without security definer issues
-- Drop and recreate to ensure proper permissions
DROP VIEW IF EXISTS public.chefs_public;

CREATE VIEW public.chefs_public 
WITH (security_barrier = true)
AS
SELECT 
    id,
    name,
    specialty, 
    image,
    bio,
    signature_dishes,
    languages,
    years_experience,
    -- Show only general location (city/state), not specific address
    CASE 
        WHEN location IS NOT NULL THEN 
            COALESCE(
                split_part(location, ',', array_length(string_to_array(location, ','), 1)),
                'Location Available'
            )
        ELSE 'Location Not Specified'
    END as general_location,
    created_at,
    updated_at
FROM public.chefs;

-- Ensure proper permissions on the view
GRANT SELECT ON public.chefs_public TO anon;
GRANT SELECT ON public.chefs_public TO authenticated;