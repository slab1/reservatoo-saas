-- Security Fix: Protect restaurant contact information from public access
-- Create a public view that excludes sensitive contact information

-- First, create a public view with only non-sensitive restaurant location data
CREATE OR REPLACE VIEW public.restaurant_locations_public AS
SELECT 
    id,
    restaurant_id,
    address,
    city,
    state,
    zip,
    operating_hours,
    created_at,
    updated_at
FROM public.restaurant_locations
WHERE deleted_at IS NULL;

-- Enable RLS on the view
ALTER VIEW public.restaurant_locations_public OWNER TO postgres;

-- Create RLS policy for public view (read-only access to filtered data)
CREATE POLICY "Anyone can view public restaurant location info"
ON public.restaurant_locations_public
FOR SELECT
TO public
USING (true);

-- Now update the main table policies to be more restrictive
-- Drop the overly permissive public policies
DROP POLICY IF EXISTS "Authenticated users can view restaurant locations" ON public.restaurant_locations;
DROP POLICY IF EXISTS "Public can view basic restaurant location info" ON public.restaurant_locations;

-- Create more secure policies for the main table
CREATE POLICY "Restaurant partners and staff can view full location details"
ON public.restaurant_locations
FOR SELECT
USING (
    -- Restaurant partners can see their own restaurants
    (authorize('restaurants.manage') OR 
     EXISTS (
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

-- Create a function to get public restaurant location data (for API consistency)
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

-- Add some indexes for better performance on the filtered queries
CREATE INDEX IF NOT EXISTS idx_restaurant_locations_deleted_at 
ON restaurant_locations(deleted_at) 
WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_restaurant_locations_restaurant_id 
ON restaurant_locations(restaurant_id);

-- Add a comment explaining the security model
COMMENT ON VIEW public.restaurant_locations_public IS 
'Public view of restaurant locations that excludes sensitive contact information (email, phone) to prevent spam and harassment. Use get_restaurant_contact_info() function for authorized access to contact details.';

COMMENT ON FUNCTION public.get_restaurant_contact_info(uuid) IS 
'Secure function to retrieve restaurant contact information. Only accessible to authenticated users with proper authorization (staff, managers, admins, or restaurant owners).';

COMMENT ON FUNCTION public.get_public_restaurant_locations() IS 
'Returns public restaurant location data without sensitive contact information. Safe for public API endpoints.';