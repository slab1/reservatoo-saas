
-- Finalize restaurant approval RLS and visibility

-- 1. Update public visibility policy for restaurants
DROP POLICY IF EXISTS "View restaurants" ON public.restaurants;
CREATE POLICY "View restaurants" ON public.restaurants
FOR SELECT USING (
  status = 'approved'
  OR public.is_admin() 
  OR admin_id = auth.uid()
);

-- 2. Update public visibility policy for restaurant_locations
-- Only show locations for approved restaurants
DROP POLICY IF EXISTS "Public can view restaurant_locations" ON public.restaurant_locations;
CREATE POLICY "Public can view restaurant_locations" ON public.restaurant_locations
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.restaurants
    WHERE restaurants.id = restaurant_locations.restaurant_id
    AND restaurants.status = 'approved'
  )
  OR public.is_admin() 
  OR public.is_restaurant_owner(restaurant_id)
);

-- 3. Update get_public_restaurant_locations function to filter by status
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
    JOIN restaurants r ON rl.restaurant_id = r.id
    WHERE rl.deleted_at IS NULL
    AND r.status = 'approved';
$$;

-- 4. Sync is_active with status for all existing records
UPDATE public.restaurants SET is_active = (status = 'approved') WHERE id IS NOT NULL;
