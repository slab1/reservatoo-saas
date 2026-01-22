-- Phase 1: Fix user_roles table - Drop recursive policies and create safe ones

-- Drop existing problematic policies on user_roles
DROP POLICY IF EXISTS "Admins can assign roles" ON public.user_roles;
DROP POLICY IF EXISTS "Restaurant admins can manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view own role" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view their own role" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Service role can manage roles" ON public.user_roles;

-- Create safe policies that don't cause recursion
-- Policy 1: Users can view their own roles (uses auth.uid() directly, no recursion)
CREATE POLICY "user_roles_select_own" ON public.user_roles
FOR SELECT USING (customer_id = auth.uid());

-- Policy 2: Service role bypass (for backend operations)
CREATE POLICY "user_roles_service_role" ON public.user_roles
FOR ALL USING (auth.role() = 'service_role');

-- Phase 2: Fix restaurants table policies
DROP POLICY IF EXISTS "Restaurant owners can manage restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Admins can manage restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Public can view restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Anyone can view restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "restaurants_public_select" ON public.restaurants;

-- Create safe restaurant policies
CREATE POLICY "restaurants_public_read" ON public.restaurants
FOR SELECT TO public USING (true);

CREATE POLICY "restaurants_admin_manage" ON public.restaurants
FOR ALL TO authenticated USING (
  admin_id = auth.uid() OR public.is_admin_user()
);

-- Phase 3: Fix restaurant_locations table policies
DROP POLICY IF EXISTS "Restaurant staff can manage locations" ON public.restaurant_locations;
DROP POLICY IF EXISTS "Public can view locations" ON public.restaurant_locations;
DROP POLICY IF EXISTS "Anyone can view restaurant locations" ON public.restaurant_locations;
DROP POLICY IF EXISTS "restaurant_locations_public_select" ON public.restaurant_locations;

-- Create safe restaurant_locations policies
CREATE POLICY "restaurant_locations_public_read" ON public.restaurant_locations
FOR SELECT TO public USING (true);

CREATE POLICY "restaurant_locations_admin_manage" ON public.restaurant_locations
FOR ALL TO authenticated USING (
  public.is_admin_user() OR 
  EXISTS (
    SELECT 1 FROM public.restaurants r 
    WHERE r.id = restaurant_id AND r.admin_id = auth.uid()
  )
);