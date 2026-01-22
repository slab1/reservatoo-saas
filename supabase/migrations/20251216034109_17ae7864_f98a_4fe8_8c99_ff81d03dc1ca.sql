-- Fix tables RLS for anonymous read access (needed for booking availability check)
DROP POLICY IF EXISTS "Block anonymous access to tables" ON tables;

CREATE POLICY "Anyone can view tables" 
ON tables 
FOR SELECT 
TO public, anon
USING (is_available = true);

CREATE POLICY "Block anonymous write to tables" 
ON tables 
FOR INSERT 
TO anon 
WITH CHECK (false);

CREATE POLICY "Block anonymous update to tables" 
ON tables 
FOR UPDATE 
TO anon 
USING (false);

CREATE POLICY "Block anonymous delete to tables" 
ON tables 
FOR DELETE 
TO anon 
USING (false);

-- Fix menu_categories for anonymous read
DROP POLICY IF EXISTS "Anyone can view menu categories" ON menu_categories;

CREATE POLICY "Anyone can view menu categories" 
ON menu_categories 
FOR SELECT 
TO public, anon
USING (is_active = true);

-- Fix menu_items for anonymous read
DROP POLICY IF EXISTS "Anyone can view menu items" ON menu_items;

CREATE POLICY "Anyone can view menu items" 
ON menu_items 
FOR SELECT 
TO public, anon
USING (is_available = true);