-- Enable public read access for restaurant related tables

-- Restaurant Settings
ALTER TABLE public.restaurant_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view restaurant_settings" ON public.restaurant_settings;
CREATE POLICY "Public can view restaurant_settings" ON public.restaurant_settings
FOR SELECT USING (true);

-- Menu Categories
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view menu_categories" ON public.menu_categories;
CREATE POLICY "Public can view menu_categories" ON public.menu_categories
FOR SELECT USING (true);

-- Menu Items
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view menu_items" ON public.menu_items;
CREATE POLICY "Public can view menu_items" ON public.menu_items
FOR SELECT USING (true);

-- Restaurant Locations
-- (Reinforce existing or add if missing)
ALTER TABLE public.restaurant_locations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view restaurant_locations" ON public.restaurant_locations;
CREATE POLICY "Public can view restaurant_locations" ON public.restaurant_locations
FOR SELECT USING (true);

-- Restaurant Gallery
ALTER TABLE public.restaurant_gallery ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view restaurant_gallery" ON public.restaurant_gallery;
CREATE POLICY "Public can view restaurant_gallery" ON public.restaurant_gallery
FOR SELECT USING (true);

-- Update restaurants policy to be safe (ensure is_active logic is correct)
-- We keep the existing policy structure but ensure it works as expected.
-- If the user was failing to fetch even active restaurants, it might be due to other reasons, 
-- but ensuring related tables are accessible is step 1.
