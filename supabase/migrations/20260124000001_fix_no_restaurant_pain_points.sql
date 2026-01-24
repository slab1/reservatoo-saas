-- Migration to fix "no restaurant" pain points
-- 1. Add status column to restaurants for approval workflow
-- 2. Update RLS policies to allow restaurant owners to register themselves

-- Add status column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'restaurants' AND COLUMN_NAME = 'status') THEN
        ALTER TABLE public.restaurants ADD COLUMN status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected'));
    END IF;
END $$;

-- Update RLS policies for restaurants table
-- Allow restaurant_owner role to insert restaurants
DROP POLICY IF EXISTS "Insert restaurants" ON public.restaurants;
CREATE POLICY "Insert restaurants" ON public.restaurants
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE customer_id = auth.uid()
    AND role IN ('superadmin', 'system_admin', 'admin', 'restaurant_owner')
  )
);

-- Allow owners to view their own pending restaurants
DROP POLICY IF EXISTS "View restaurants" ON public.restaurants;
CREATE POLICY "View restaurants" ON public.restaurants
FOR SELECT USING (
  is_active = true 
  OR status = 'approved'
  OR public.is_admin() 
  OR admin_id = auth.uid()
);

-- Update RLS for restaurant_locations to allow insertion during registration
DROP POLICY IF EXISTS "Manage restaurant_locations" ON public.restaurant_locations;
CREATE POLICY "Manage restaurant_locations" ON public.restaurant_locations
FOR ALL USING (
  public.is_admin() 
  OR public.is_restaurant_owner(restaurant_id)
)
WITH CHECK (
  public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.restaurants
    WHERE id = restaurant_id
    AND admin_id = auth.uid()
  )
);

-- Add helpful comments
COMMENT ON COLUMN public.restaurants.status IS 'The approval status of the restaurant (pending, approved, rejected).';
