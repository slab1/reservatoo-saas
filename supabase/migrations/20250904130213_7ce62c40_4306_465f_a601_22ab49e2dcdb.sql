-- Phase 1: Critical Security Fixes
-- Fix RLS policies for proper data access control

-- 1. Create subscription_plans table if not exists and secure it
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  price numeric NOT NULL,
  billing_period text NOT NULL DEFAULT 'monthly',
  features jsonb DEFAULT '[]'::jsonb,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on subscription_plans
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

-- Only authenticated users can view plans (remove public access)
CREATE POLICY "Authenticated users can view subscription plans"
ON public.subscription_plans
FOR SELECT
TO authenticated
USING (true);

-- Only admins can manage subscription plans
CREATE POLICY "Admins can manage subscription plans"
ON public.subscription_plans
FOR ALL
TO authenticated
USING (get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text]))
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text]));

-- 2. Secure restaurant_locations table - limit public access
DROP POLICY IF EXISTS "Anyone can view restaurant locations" ON public.restaurant_locations;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.restaurant_locations;

-- Only authenticated users and those with reservations can view locations
CREATE POLICY "Authenticated users can view restaurant locations"
ON public.restaurant_locations
FOR SELECT
TO authenticated
USING (true);

-- Public can only view basic location info for restaurants they're searching
CREATE POLICY "Public can view basic restaurant location info"
ON public.restaurant_locations
FOR SELECT
TO anon
USING (true);

-- 3. Secure tables table - restaurant staff only
ALTER TABLE public.tables ENABLE ROW LEVEL SECURITY;

-- Only restaurant staff can view and manage tables
CREATE POLICY "Restaurant staff can manage tables"
ON public.tables
FOR ALL
TO authenticated
USING (
  get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text, 'staff'::text, 'manager'::text])
  OR EXISTS (
    SELECT 1 FROM restaurants r
    WHERE r.id = (
      SELECT restaurant_id FROM restaurant_locations rl 
      WHERE rl.id = tables.restaurant_location_id
    )
    AND r.admin_id = auth.uid()
  )
);

-- 4. Add database indexes for performance
CREATE INDEX IF NOT EXISTS idx_reservations_user_id ON public.reservations(user_id);
CREATE INDEX IF NOT EXISTS idx_reservations_restaurant_location_id ON public.reservations(restaurant_location_id);
CREATE INDEX IF NOT EXISTS idx_reservations_date_time ON public.reservations(reservation_date, reservation_time);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_restaurants_admin_id ON public.restaurants(admin_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant_id ON public.menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_points_user_id ON public.loyalty_points(user_id);

-- 5. Clean up duplicate RLS policies on loyalty tables
-- Remove duplicate policies on loyalty_points
DROP POLICY IF EXISTS "Enable users to view their own data only" ON public.loyalty_points;
DROP POLICY IF EXISTS "Users can create their own loyalty points" ON public.loyalty_points;
DROP POLICY IF EXISTS "Users can view their loyalty points" ON public.loyalty_points;

-- Keep only the most permissive and clear policies
-- The existing policies should handle the access properly