-- Fix RLS policies and add missing functionality

-- First, let's ensure all RLS policies are correct
-- Check if users can actually create restaurants - the RLS seems restrictive

-- Allow authenticated users to create restaurants
DROP POLICY IF EXISTS "Managers and above can manage their restaurants" ON restaurants;
DROP POLICY IF EXISTS "Superadmins can insert restaurants" ON restaurants;

CREATE POLICY "Authenticated users can create restaurants" ON restaurants
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);

-- Allow restaurant owners to update their own restaurants  
CREATE POLICY "Restaurant owners can update own restaurants" ON restaurants
FOR UPDATE 
USING (admin_id = auth.uid() OR get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text]))
WITH CHECK (admin_id = auth.uid() OR get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text]));

-- Ensure users can create tables for their restaurant locations
CREATE POLICY "Restaurant owners can create tables" ON tables
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM restaurant_locations rl
    JOIN restaurants r ON r.id = rl.restaurant_id 
    WHERE rl.id = restaurant_location_id 
    AND r.admin_id = auth.uid()
  ) 
  OR get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text, 'staff'::text, 'manager'::text])
);

-- Allow restaurant owners to manage their tables
CREATE POLICY "Restaurant owners can manage tables" ON tables
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM restaurant_locations rl
    JOIN restaurants r ON r.id = rl.restaurant_id 
    WHERE rl.id = restaurant_location_id 
    AND r.admin_id = auth.uid()
  ) 
  OR get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text, 'staff'::text, 'manager'::text])
);

-- Create some sample tables for existing restaurant locations if they don't have any
INSERT INTO tables (restaurant_location_id, table_number, capacity, is_available, section)
SELECT 
  rl.id,
  'T' || generate_series(1, 8)::text,
  CASE 
    WHEN generate_series(1, 8) <= 4 THEN 2
    WHEN generate_series(1, 8) <= 6 THEN 4
    ELSE 6
  END,
  true,
  CASE 
    WHEN generate_series(1, 8) <= 4 THEN 'Main Dining'
    ELSE 'Private Section'
  END
FROM restaurant_locations rl
WHERE NOT EXISTS (
  SELECT 1 FROM tables t WHERE t.restaurant_location_id = rl.id
)
AND EXISTS (SELECT 1 FROM restaurants r WHERE r.id = rl.restaurant_id);

-- Create default user roles for users who don't have them
INSERT INTO user_roles (user_id, role)
SELECT DISTINCT 
  r.admin_id,
  'manager'
FROM restaurants r 
WHERE r.admin_id IS NOT NULL
AND NOT EXISTS (
  SELECT 1 FROM user_roles ur WHERE ur.user_id = r.admin_id
);

-- Fix the get_available_tables function to ensure it has proper search path
DROP FUNCTION IF EXISTS get_available_tables(uuid, date, time, integer);
CREATE OR REPLACE FUNCTION public.get_available_tables(
  location_id uuid, 
  reservation_date date, 
  reservation_time time without time zone, 
  party_size integer
)
RETURNS TABLE(
  id uuid, 
  table_number text, 
  capacity integer, 
  section text, 
  restaurant_location_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        t.id,
        t.table_number,
        t.capacity,
        t.section,
        t.restaurant_location_id
    FROM public.tables t
    WHERE t.restaurant_location_id = location_id
      AND t.capacity >= party_size
      AND t.is_available = true
      AND NOT EXISTS (
          SELECT 1 
          FROM public.reservations r 
          WHERE r.table_id = t.id 
            AND r.reservation_date = reservation_date
            AND r.reservation_time = reservation_time
            AND r.status IN ('confirmed', 'pending')
      );
END;
$$;