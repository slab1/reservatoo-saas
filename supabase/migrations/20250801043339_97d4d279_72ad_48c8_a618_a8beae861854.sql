-- Fix remaining function that likely doesn't have search_path - checking can_manage_role(target_role text)
CREATE OR REPLACE FUNCTION public.can_manage_role(target_role text)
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