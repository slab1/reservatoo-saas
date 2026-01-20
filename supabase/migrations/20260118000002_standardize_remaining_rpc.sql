
-- Migration to standardize remaining security functions to use _user_id
-- This completes the standardization effort started in 20260117000000_fix_auth_and_user_roles.sql

-- 1. Update has_role
DROP FUNCTION IF EXISTS public.has_role(uuid, text);
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.user_roles 
        WHERE user_id = _user_id AND role = _role
    );
END;
$$;

-- 2. Update has_role_group
DROP FUNCTION IF EXISTS public.has_role_group(uuid, text);
CREATE OR REPLACE FUNCTION public.has_role_group(_user_id uuid, _group_name text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    user_role text;
BEGIN
    SELECT role INTO user_role FROM public.user_roles WHERE user_id = _user_id LIMIT 1;
    
    RETURN CASE _group_name
        WHEN 'admin' THEN user_role IN ('superadmin', 'system_admin')
        WHEN 'partners' THEN user_role IN ('restaurant_owner', 'restaurant_manager')
        WHEN 'restaurant_staff' THEN user_role IN ('restaurant_staff', 'inventory_manager')
        WHEN 'customer' THEN user_role = 'customer'
        ELSE false
    END;
END;
$$;

-- 3. Update can_access_restaurant
DROP FUNCTION IF EXISTS public.can_access_restaurant(uuid, uuid);
CREATE OR REPLACE FUNCTION public.can_access_restaurant(_user_id uuid, _restaurant_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Admins can access everything
    IF EXISTS (
        SELECT 1 FROM public.user_roles 
        WHERE user_id = _user_id AND role IN ('superadmin', 'system_admin')
    ) THEN
        RETURN true;
    END IF;

    -- Staff and owners can access their restaurant
    RETURN EXISTS (
        SELECT 1 FROM public.user_roles 
        WHERE user_id = _user_id 
        AND restaurant_id = _restaurant_id
    ) OR EXISTS (
        SELECT 1 FROM public.restaurants
        WHERE id = _restaurant_id AND admin_id = _user_id
    );
END;
$$;

-- 4. Update can_manage_restaurant
DROP FUNCTION IF EXISTS public.can_manage_restaurant(uuid, uuid);
CREATE OR REPLACE FUNCTION public.can_manage_restaurant(_user_id uuid, _restaurant_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Admins can manage everything
    IF EXISTS (
        SELECT 1 FROM public.user_roles 
        WHERE user_id = _user_id AND role IN ('superadmin', 'system_admin')
    ) THEN
        RETURN true;
    END IF;

    -- Only owners and managers can manage a restaurant
    RETURN EXISTS (
        SELECT 1 FROM public.user_roles 
        WHERE user_id = _user_id 
        AND restaurant_id = _restaurant_id
        AND role IN ('restaurant_owner', 'restaurant_manager')
    ) OR EXISTS (
        SELECT 1 FROM public.restaurants
        WHERE id = _restaurant_id AND admin_id = _user_id
    );
END;
$$;
