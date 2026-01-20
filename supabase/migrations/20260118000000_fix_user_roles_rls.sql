
-- Migration to fix RLS policies for user_roles table
-- This allows admins to view and manage roles for other users

-- Drop existing restricted policies if they exist
DROP POLICY IF EXISTS "user_roles_admin_select" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_admin_all" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;

-- Helper function to check if user can view all roles
CREATE OR REPLACE FUNCTION public.can_view_all_roles()
RETURNS boolean AS $$
BEGIN
  -- Admins and internal staff can view roles
  RETURN public.is_admin() OR public.get_user_role() IN ('restaurant_owner', 'restaurant_manager', 'restaurant_staff');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Helper function to check role management permissions with strict hierarchy
CREATE OR REPLACE FUNCTION public.can_manage_target_role(target_user_id uuid, new_role text)
RETURNS boolean AS $$
DECLARE
    manager_role text;
    current_target_role text;
BEGIN
    -- 1. Get manager's role
    manager_role := public.get_user_role();
    
    -- 2. Superadmins can do anything EXCEPT downgrade themselves if they are the last one
    IF manager_role = 'superadmin' THEN
        -- Prevent self-lockout: if changing own role and it's not superadmin, check if other superadmins exist
        IF auth.uid() = target_user_id AND new_role != 'superadmin' THEN
            IF (SELECT count(*) FROM public.user_roles WHERE role = 'superadmin') <= 1 THEN
                RETURN false;
            END IF;
        END IF;
        RETURN true;
    END IF;

    -- 3. Prevent non-superadmins from modifying their own roles (prevents self-promotion)
    IF auth.uid() = target_user_id THEN
        RETURN false;
    END IF;

    -- 4. Get current role of the target user
    SELECT role INTO current_target_role FROM public.user_roles WHERE user_id = target_user_id;

    -- 5. Strict Hierarchy Check:
    -- A manager can only manage roles strictly BELOW their own level
    -- and cannot promote someone TO their own level or higher.
    RETURN (
        CASE manager_role
            WHEN 'system_admin' THEN new_role NOT IN ('superadmin', 'system_admin') 
                                 AND current_target_role NOT IN ('superadmin', 'system_admin')
            WHEN 'restaurant_owner' THEN new_role IN ('restaurant_manager', 'restaurant_staff', 'inventory_manager', 'customer')
                                     AND current_target_role IN ('restaurant_manager', 'restaurant_staff', 'inventory_manager', 'customer')
            ELSE false
        END
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Policy to allow viewing roles
CREATE POLICY "user_roles_select_policy" ON public.user_roles
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.can_view_all_roles());

-- Policy to allow managing roles with strict hierarchy
CREATE POLICY "user_roles_manage_policy" ON public.user_roles
FOR ALL TO authenticated
USING (public.can_manage_target_role(user_id, role))
WITH CHECK (public.can_manage_target_role(user_id, role));

-- Ensure the audit trigger is also enabled for the user_roles table
-- (It should already be from previous migrations, but good to ensure)
DROP TRIGGER IF EXISTS role_audit_trigger ON public.user_roles;
CREATE TRIGGER role_audit_trigger
  AFTER INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_role_changes();
