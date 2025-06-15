
-- Drop and recreate the can_manage_role function with proper logic
DROP FUNCTION IF EXISTS public.can_manage_role();
DROP FUNCTION IF EXISTS public.can_manage_role(text, text);

-- Create the correct can_manage_role function
CREATE OR REPLACE FUNCTION public.can_manage_role(manager_role text, target_role text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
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
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.can_manage_role(text, text) TO authenticated;
