-- Fix remaining functions without search_path set
CREATE OR REPLACE FUNCTION public.user_has_role(user_id bigint, role_name text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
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

CREATE OR REPLACE FUNCTION public.user_roles(user_id uuid, required_role text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    user_role TEXT;
BEGIN
    SELECT role INTO user_role FROM public.user_roles WHERE user_id = user_id;
    RETURN user_role = required_role OR 
           (user_role = 'admin' AND required_role IN ('manager', 'staff', 'user')) OR
           (user_role = 'manager' AND required_role IN ('staff', 'user')) OR
           (user_role = 'staff' AND required_role = 'user');
END;
$function$;