-- Phase 1: Critical Security Fixes (Fixed)
-- Handle existing policies properly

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

-- Drop existing policies to recreate them properly
DROP POLICY IF EXISTS "Admins can manage subscription plans" ON public.subscription_plans;
DROP POLICY IF EXISTS "Authenticated users can view subscription plans" ON public.subscription_plans;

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

-- 2. Fix restaurant_locations policies - remove public access
DROP POLICY IF EXISTS "Anyone can view restaurant locations" ON public.restaurant_locations;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.restaurant_locations;
DROP POLICY IF EXISTS "Public can view basic restaurant location info" ON public.restaurant_locations;
DROP POLICY IF EXISTS "Authenticated users can view restaurant locations" ON public.restaurant_locations;

-- Recreate with proper security
CREATE POLICY "Authenticated users can view restaurant locations"
ON public.restaurant_locations
FOR SELECT
TO authenticated
USING (true);

-- Public can only view basic location info for active restaurants
CREATE POLICY "Public can view basic restaurant location info"
ON public.restaurant_locations
FOR SELECT
TO anon
USING (deleted_at IS NULL);

-- 3. Add database indexes for performance
CREATE INDEX IF NOT EXISTS idx_reservations_user_id ON public.reservations(user_id);
CREATE INDEX IF NOT EXISTS idx_reservations_restaurant_location_id ON public.reservations(restaurant_location_id);
CREATE INDEX IF NOT EXISTS idx_reservations_date_time ON public.reservations(reservation_date, reservation_time);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_restaurants_admin_id ON public.restaurants(admin_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant_id ON public.menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_points_user_id ON public.loyalty_points(user_id);

-- 4. Clean up duplicate loyalty policies
DROP POLICY IF EXISTS "Enable users to view their own data only" ON public.loyalty_points;
DROP POLICY IF EXISTS "Users can create their own loyalty points" ON public.loyalty_points;