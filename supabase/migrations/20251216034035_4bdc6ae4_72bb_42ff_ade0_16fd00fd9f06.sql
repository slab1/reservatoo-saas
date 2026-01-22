-- Fix restaurant_locations RLS for anonymous read access
DROP POLICY IF EXISTS "Anyone can view restaurant locations" ON restaurant_locations;
DROP POLICY IF EXISTS "Block anonymous access" ON restaurant_locations;

-- Allow both anonymous and authenticated users to read locations
CREATE POLICY "Anyone can view restaurant locations" 
ON restaurant_locations 
FOR SELECT 
TO public, anon
USING (
  EXISTS (
    SELECT 1 FROM restaurants 
    WHERE restaurants.id = restaurant_locations.restaurant_id 
    AND restaurants.is_active = true
  )
);

-- Block anonymous write operations only
CREATE POLICY "Block anonymous insert on locations" 
ON restaurant_locations 
FOR INSERT 
TO anon 
WITH CHECK (false);

CREATE POLICY "Block anonymous update on locations" 
ON restaurant_locations 
FOR UPDATE 
TO anon 
USING (false);

CREATE POLICY "Block anonymous delete on locations" 
ON restaurant_locations 
FOR DELETE 
TO anon 
USING (false);