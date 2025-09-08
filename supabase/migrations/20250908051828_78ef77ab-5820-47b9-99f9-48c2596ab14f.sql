-- Security Fix: Protect restaurant contact information from public access
-- Use functions instead of views with RLS policies

-- Drop the overly permissive public policies first
DROP POLICY IF EXISTS "Authenticated users can view restaurant locations" ON public.restaurant_locations;
DROP POLICY IF EXISTS "Public can view basic restaurant location info" ON public.restaurant_locations;

-- Create more secure policies for the main table
CREATE POLICY "Restaurant partners and staff can view full location details"
ON public.restaurant_locations
FOR SELECT
USING (
    -- Restaurant partners can see their own restaurants
    (EXISTS (
        SELECT 1 FROM partner_restaurants pr
        JOIN restaurant_partners rp ON pr.partner_id = rp.id
        WHERE pr.restaurant_id = restaurant_locations.restaurant_id 
        AND rp.user_id = auth.uid()
    )) OR
    -- Restaurant admins can see their own restaurants
    (EXISTS (
        SELECT 1 FROM restaurants
        WHERE restaurants.id = restaurant_locations.restaurant_id 
        AND restaurants.admin_id = auth.uid()
    )) OR
    -- Staff and above can see all
    (user_has_role(auth.uid(), 'staff') OR 
     user_has_role(auth.uid(), 'manager') OR 
     user_has_role(auth.uid(), 'admin'))
);

-- Create a function to get public restaurant location data (excludes email/phone)
CREATE OR REPLACE FUNCTION public.get_public_restaurant_locations()
RETURNS TABLE(
    id uuid,
    restaurant_id uuid,
    address text,
    city text,
    state text,
    zip text,
    operating_hours jsonb,
    created_at timestamptz,
    updated_at timestamptz
) 
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
    SELECT 
        rl.id,
        rl.restaurant_id,
        rl.address,
        rl.city,
        rl.state,
        rl.zip,
        rl.operating_hours,
        rl.created_at,
        rl.updated_at
    FROM restaurant_locations rl
    WHERE rl.deleted_at IS NULL;
$$;

-- Create a secure function to get restaurant contact info for authenticated users only
CREATE OR REPLACE FUNCTION public.get_restaurant_contact_info(location_id uuid)
RETURNS TABLE(
    email text,
    phone text
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
    current_user_id uuid;
    user_role text;
BEGIN
    current_user_id := auth.uid();
    
    -- Must be authenticated
    IF current_user_id IS NULL THEN
        RETURN;
    END IF;
    
    -- Get user role
    SELECT role INTO user_role FROM user_roles WHERE user_id = current_user_id;
    
    -- Only allow access to contact info for:
    -- 1. Staff/Manager/Admin users
    -- 2. Restaurant partners who own this restaurant
    -- 3. Restaurant admins who own this restaurant
    IF user_role IN ('staff', 'manager', 'admin', 'superadmin') OR
       EXISTS (
           SELECT 1 FROM restaurant_locations rl
           JOIN partner_restaurants pr ON pr.restaurant_id = rl.restaurant_id
           JOIN restaurant_partners rp ON rp.id = pr.partner_id
           WHERE rl.id = location_id AND rp.user_id = current_user_id
       ) OR
       EXISTS (
           SELECT 1 FROM restaurant_locations rl
           JOIN restaurants r ON r.id = rl.restaurant_id
           WHERE rl.id = location_id AND r.admin_id = current_user_id
       ) THEN
        
        RETURN QUERY
        SELECT rl.email, rl.phone
        FROM restaurant_locations rl
        WHERE rl.id = location_id;
    END IF;
END;
$$;

-- Create a comprehensive function that returns location data with conditional contact info
CREATE OR REPLACE FUNCTION public.get_restaurant_location_details(location_id uuid)
RETURNS TABLE(
    id uuid,
    restaurant_id uuid,
    address text,
    city text,
    state text,
    zip text,
    operating_hours jsonb,
    email text,
    phone text,
    created_at timestamptz,
    updated_at timestamptz,
    has_contact_access boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
    current_user_id uuid;
    user_role text;
    has_access boolean := false;
BEGIN
    current_user_id := auth.uid();
    
    -- Check if user has access to contact info
    IF current_user_id IS NOT NULL THEN
        SELECT role INTO user_role FROM user_roles WHERE user_id = current_user_id;
        
        IF user_role IN ('staff', 'manager', 'admin', 'superadmin') OR
           EXISTS (
               SELECT 1 FROM restaurant_locations rl
               JOIN partner_restaurants pr ON pr.restaurant_id = rl.restaurant_id
               JOIN restaurant_partners rp ON rp.id = pr.partner_id
               WHERE rl.id = location_id AND rp.user_id = current_user_id
           ) OR
           EXISTS (
               SELECT 1 FROM restaurant_locations rl
               JOIN restaurants r ON r.id = rl.restaurant_id
               WHERE rl.id = location_id AND r.admin_id = current_user_id
           ) THEN
            has_access := true;
        END IF;
    END IF;
    
    -- Return data with conditional contact info
    RETURN QUERY
    SELECT 
        rl.id,
        rl.restaurant_id,
        rl.address,
        rl.city,
        rl.state,
        rl.zip,
        rl.operating_hours,
        CASE WHEN has_access THEN rl.email ELSE NULL END as email,
        CASE WHEN has_access THEN rl.phone ELSE NULL END as phone,
        rl.created_at,
        rl.updated_at,
        has_access
    FROM restaurant_locations rl
    WHERE rl.id = location_id AND rl.deleted_at IS NULL;
END;
$$;

-- Add performance indexes
CREATE INDEX IF NOT EXISTS idx_restaurant_locations_deleted_at 
ON restaurant_locations(deleted_at) 
WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_restaurant_locations_restaurant_id 
ON restaurant_locations(restaurant_id);

-- Add helpful comments
COMMENT ON FUNCTION public.get_public_restaurant_locations() IS 
'Returns public restaurant location data without sensitive contact information (email, phone) to prevent spam and harassment. Safe for public API endpoints.';

COMMENT ON FUNCTION public.get_restaurant_contact_info(uuid) IS 
'Secure function to retrieve restaurant contact information. Only accessible to authenticated users with proper authorization (staff, managers, admins, or restaurant owners).';

COMMENT ON FUNCTION public.get_restaurant_location_details(uuid) IS 
'Comprehensive function that returns restaurant location details with conditional access to contact information based on user authorization.';

-- Log the security enhancement
INSERT INTO public.security_audit_log (
    event_type,
    description,
    severity,
    affected_table,
    mitigation_applied,
    created_at
) VALUES (
    'contact_info_protection',
    'Implemented contact information protection for restaurant_locations table to prevent spam and harassment',
    'high',
    'restaurant_locations',
    'Created secure functions for filtered public access and restricted direct table access to authorized users only',
    NOW()
) ON CONFLICT DO NOTHING;