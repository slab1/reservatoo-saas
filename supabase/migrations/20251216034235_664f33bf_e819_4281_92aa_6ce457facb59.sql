-- Simplify RLS policies - use PUBLIC role which includes all users including anonymous
DROP POLICY IF EXISTS "Anyone can view active restaurants" ON restaurants;
DROP POLICY IF EXISTS "Block anonymous write access" ON restaurants;
DROP POLICY IF EXISTS "Block anonymous update access" ON restaurants;
DROP POLICY IF EXISTS "Block anonymous delete access" ON restaurants;

-- Single SELECT policy for all users
CREATE POLICY "Public can view active restaurants" 
ON restaurants 
FOR SELECT 
USING (is_active = true);

-- Restaurant owners can do everything
-- (existing policy "Restaurant owners can manage restaurants" already covers this)

-- Simplify restaurant_locations
DROP POLICY IF EXISTS "Anyone can view restaurant locations" ON restaurant_locations;
DROP POLICY IF EXISTS "Block anonymous insert on locations" ON restaurant_locations;
DROP POLICY IF EXISTS "Block anonymous update on locations" ON restaurant_locations;
DROP POLICY IF EXISTS "Block anonymous delete on locations" ON restaurant_locations;

CREATE POLICY "Public can view restaurant locations" 
ON restaurant_locations 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM restaurants 
    WHERE restaurants.id = restaurant_locations.restaurant_id 
    AND restaurants.is_active = true
  )
);

-- Simplify tables
DROP POLICY IF EXISTS "Anyone can view tables" ON tables;
DROP POLICY IF EXISTS "Block anonymous write to tables" ON tables;
DROP POLICY IF EXISTS "Block anonymous update to tables" ON tables;
DROP POLICY IF EXISTS "Block anonymous delete to tables" ON tables;

CREATE POLICY "Public can view available tables" 
ON tables 
FOR SELECT 
USING (is_available = true);

-- Simplify menu_categories
DROP POLICY IF EXISTS "Anyone can view menu categories" ON menu_categories;

CREATE POLICY "Public can view active menu categories" 
ON menu_categories 
FOR SELECT 
USING (is_active = true);

-- Simplify menu_items
DROP POLICY IF EXISTS "Anyone can view menu items" ON menu_items;

CREATE POLICY "Public can view available menu items" 
ON menu_items 
FOR SELECT 
USING (is_available = true);