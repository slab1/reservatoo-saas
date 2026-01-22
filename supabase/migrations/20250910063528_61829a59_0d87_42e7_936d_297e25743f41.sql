-- CRITICAL SECURITY FIXES - Handle existing objects

-- 1. Drop and recreate secure public chef view
DROP VIEW IF EXISTS public.chefs_public_secure;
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

-- 2. Secure chef data access - Remove overly permissive policies
DROP POLICY IF EXISTS "Public chef access" ON public.chefs;
DROP POLICY IF EXISTS "Chef can view own record" ON public.chefs;

-- Create more restrictive chef policies
CREATE POLICY "Authenticated users can view basic chef info"
ON public.chefs
FOR SELECT
TO authenticated
USING (true);

-- 3. Secure menu items - require authentication for detailed access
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

-- 4. Add missing RLS policies for floor_plans
DROP POLICY IF EXISTS "Authenticated staff can view floor plans" ON public.floor_plans;
DROP POLICY IF EXISTS "Managers can manage floor plans" ON public.floor_plans;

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

-- 5. Secure marketing campaigns - add missing policies
DROP POLICY IF EXISTS "Public can view active campaigns" ON public.marketing_campaigns;

CREATE POLICY "Public can view active campaigns"
ON public.marketing_campaigns
FOR SELECT
TO anon
USING (status = 'active' AND start_date <= now() AND end_date >= now());

-- 6. Add audit logging for role changes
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

DROP POLICY IF EXISTS "Admins can view role audit logs" ON public.role_change_audit;

CREATE POLICY "Admins can view role audit logs"
ON public.role_change_audit
FOR SELECT
TO authenticated
USING (get_user_role(auth.uid()) IN ('admin', 'superadmin'));

-- 7. Create trigger for role change auditing
DROP TRIGGER IF EXISTS role_audit_trigger ON public.user_roles;
DROP FUNCTION IF EXISTS public.audit_role_changes();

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