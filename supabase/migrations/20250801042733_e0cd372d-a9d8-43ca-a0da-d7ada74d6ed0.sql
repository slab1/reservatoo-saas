-- Fix database functions security issues (search path)
CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT role FROM public.user_roles WHERE user_id = $1 LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.can_manage_role(manager_role text, target_role text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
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

CREATE OR REPLACE FUNCTION public.user_has_role(user_id uuid, required_role text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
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

CREATE OR REPLACE FUNCTION public.get_user_role()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN (SELECT role FROM public.user_roles WHERE user_id = auth.uid());
END;
$function$;

CREATE OR REPLACE FUNCTION public.can_manage_role()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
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

CREATE OR REPLACE FUNCTION public.has_menu_category_permission()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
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

CREATE OR REPLACE FUNCTION public.is_staff()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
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