
-- Migration to fix restaurant editing and RLS issues
-- 1. Update is_admin function to include restaurant owners and managers
-- 2. Fix RLS policies for restaurants to allow owners to edit their own data
-- 3. Fix RLS policies for related tables

-- Update is_admin function
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE customer_id = auth.uid()
    AND role IN ('superadmin', 'system_admin', 'admin', 'restaurant_owner', 'restaurant_manager')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Helper function to check restaurant ownership
CREATE OR REPLACE FUNCTION public.is_restaurant_owner(target_restaurant_id uuid)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.restaurants
    WHERE id = target_restaurant_id
    AND admin_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Fix restaurants table policies
DROP POLICY IF EXISTS "Admins can update restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Admins can update %I" ON public.restaurants;
DROP POLICY IF EXISTS "Restaurant owners can update own restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Anyone can view active restaurants" ON public.restaurants;

-- SELECT: Public can view active, owners/admins can view all
CREATE POLICY "View restaurants" ON public.restaurants
FOR SELECT USING (
  is_active = true 
  OR public.is_admin() 
  OR admin_id = auth.uid()
);

-- UPDATE: Admins or the specific owner
CREATE POLICY "Update restaurants" ON public.restaurants
FOR UPDATE USING (
  public.is_admin() 
  OR admin_id = auth.uid()
);

-- INSERT: Only system admins can create new restaurants for now
-- (If we want owners to be able to register themselves, this would need to change)
DROP POLICY IF EXISTS "Admins can insert restaurants" ON public.restaurants;
CREATE POLICY "Insert restaurants" ON public.restaurants
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE customer_id = auth.uid()
    AND role IN ('superadmin', 'system_admin', 'admin')
  )
);

-- DELETE: Only system admins
DROP POLICY IF EXISTS "Admins can delete restaurants" ON public.restaurants;
CREATE POLICY "Delete restaurants" ON public.restaurants
FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE customer_id = auth.uid()
    AND role IN ('superadmin', 'system_admin', 'admin')
  )
);

-- Fix related tables (locations, tables, menu_categories, menu_items)
-- We'll apply a similar logic: admins or restaurant owners can manage

-- Restaurant Locations
ALTER TABLE public.restaurant_locations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage restaurant_locations" ON public.restaurant_locations;
DROP POLICY IF EXISTS "Admins can update restaurant_locations" ON public.restaurant_locations;

CREATE POLICY "Manage restaurant_locations" ON public.restaurant_locations
FOR ALL USING (
  public.is_admin() 
  OR public.is_restaurant_owner(restaurant_id)
);

-- Tables
ALTER TABLE public.tables ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage tables" ON public.tables;
DROP POLICY IF EXISTS "Admins can update tables" ON public.tables;

CREATE POLICY "Manage tables" ON public.tables
FOR ALL USING (
  public.is_admin() 
  OR public.is_restaurant_owner(restaurant_id)
);

-- Menu Categories
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage menu_categories" ON public.menu_categories;

CREATE POLICY "Manage menu_categories" ON public.menu_categories
FOR ALL USING (
  public.is_admin() 
  OR public.is_restaurant_owner(restaurant_id)
);

-- Menu Items
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage menu_items" ON public.menu_items;

CREATE POLICY "Manage menu_items" ON public.menu_items
FOR ALL USING (
  public.is_admin() 
  OR public.is_restaurant_owner(restaurant_id)
);
