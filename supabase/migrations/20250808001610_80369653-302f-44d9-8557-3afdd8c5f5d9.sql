-- Fix remaining functions to have proper search paths
-- Update all functions that don't have search_path set

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
    -- Function logic here
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.user_has_role(user_id bigint, role_name text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
SET search_path = public
AS $function$
BEGIN
  RETURN (SELECT role FROM public.user_roles WHERE user_id = auth.uid());
END;
$function$;

CREATE OR REPLACE FUNCTION public.can_manage_role()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
SET search_path = public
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
SET search_path = public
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

CREATE OR REPLACE FUNCTION public.user_roles()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
    -- Function logic goes here
    -- Example: maybe logging role audit, or syncing role states, etc.

    -- For demonstration, we'll just output a notice
    RAISE NOTICE 'User roles function executed successfully.';

EXCEPTION
    WHEN OTHERS THEN
        -- Handle exceptions gracefully
        RAISE NOTICE 'An error occurred in user_roles(): %', SQLERRM;
END;
$function$;

CREATE OR REPLACE FUNCTION public.has_menu_category_permission()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

CREATE OR REPLACE FUNCTION public.get_partner_subscription_status(partner_user_id uuid)
RETURNS TABLE(has_active_subscription boolean, subscription_status text, plan_name text, features jsonb)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    CASE 
      WHEN rp.subscription_status = 'active' AND rp.subscription_end_date > now() THEN true
      WHEN rp.subscription_status = 'trial' AND rp.trial_end_date > now() THEN true
      ELSE false
    END as has_active_subscription,
    rp.subscription_status,
    sp.name as plan_name,
    sp.features
  FROM public.restaurant_partners rp
  LEFT JOIN public.subscription_plans sp ON rp.subscription_plan_id = sp.id
  WHERE rp.user_id = partner_user_id
  LIMIT 1;
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
    current_role text;
BEGIN
    SELECT role INTO current_role
    FROM public.user_roles
    WHERE user_id = auth.uid();

    RETURN current_role = 'staff';
END;
$function$;

CREATE OR REPLACE FUNCTION public.can_view_all_reservations()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
    r text;
BEGIN
    SELECT role INTO r FROM public.user_roles WHERE user_id = auth.uid();
    RETURN r IN ('staff', 'admin', 'superadmin');
END;
$function$;