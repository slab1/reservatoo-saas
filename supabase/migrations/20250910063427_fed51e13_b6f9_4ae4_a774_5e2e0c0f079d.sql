-- CRITICAL SECURITY FIXES

-- 1. Create secure public chef view (excluding sensitive data)
CREATE VIEW public.chefs_public_secure AS
SELECT 
  id,
  name,
  specialty,
  CASE 
    WHEN LENGTH(bio) > 200 THEN LEFT(bio, 200) || '...'
    ELSE bio
  END as bio,
  years_experience,
  signature_dishes,
  languages,
  image,
  -- Only show general location, not exact address
  CASE 
    WHEN location ~ ',' THEN SPLIT_PART(location, ',', -1)
    ELSE 'Available for hire'
  END as general_location,
  created_at,
  updated_at
FROM public.chefs;

-- 2. Fix database function security - Add SECURITY DEFINER and proper search_path
CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT role FROM public.user_roles WHERE user_id = $1 LIMIT 1;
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

-- 3. Secure chef data access - Remove overly permissive policies
DROP POLICY IF EXISTS "Public chef access" ON public.chefs;
DROP POLICY IF EXISTS "Chef can view own record" ON public.chefs;

-- Create more restrictive chef policies
CREATE POLICY "Authenticated users can view basic chef info"
ON public.chefs
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Chefs can manage own data"
ON public.chefs
FOR ALL
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all chef data"
ON public.chefs
FOR ALL
TO authenticated
USING (get_user_role(auth.uid()) IN ('admin', 'superadmin'));

-- 4. Secure menu items - require authentication for detailed access
DROP POLICY IF EXISTS "Anyone can view menu items" ON public.menu_items;

CREATE POLICY "Public can view basic menu info"
ON public.menu_items
FOR SELECT
TO anon
USING (is_available = true);

CREATE POLICY "Authenticated users can view all menu items"
ON public.menu_items
FOR SELECT
TO authenticated
USING (true);

-- 5. Add missing RLS policies for floor_plans
CREATE POLICY "Authenticated staff can view floor plans"
ON public.floor_plans
FOR SELECT
TO authenticated
USING (user_has_role(auth.uid(), 'staff'));

CREATE POLICY "Managers can manage floor plans"
ON public.floor_plans
FOR ALL
TO authenticated
USING (user_has_role(auth.uid(), 'manager') OR user_has_role(auth.uid(), 'admin'));

-- 6. Secure marketing campaigns - add missing policies
CREATE POLICY "Public can view active campaigns"
ON public.marketing_campaigns
FOR SELECT
TO anon
USING (status = 'active' AND start_date <= now() AND end_date >= now());

-- 7. Add audit logging for role changes
CREATE TABLE IF NOT EXISTS public.role_change_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  old_role text,
  new_role text,
  changed_by uuid,
  changed_at timestamp with time zone DEFAULT now(),
  reason text
);

ALTER TABLE public.role_change_audit ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view role audit logs"
ON public.role_change_audit
FOR SELECT
TO authenticated
USING (get_user_role(auth.uid()) IN ('admin', 'superadmin'));

-- 8. Create trigger for role change auditing
CREATE OR REPLACE FUNCTION public.audit_role_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.role != NEW.role THEN
    INSERT INTO public.role_change_audit (user_id, old_role, new_role, changed_by, reason)
    VALUES (NEW.user_id, OLD.role, NEW.role, auth.uid(), 'Role updated via application');
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO public.role_change_audit (user_id, old_role, new_role, changed_by, reason)
    VALUES (NEW.user_id, NULL, NEW.role, auth.uid(), 'Initial role assignment');
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER role_audit_trigger
  AFTER INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_role_changes();