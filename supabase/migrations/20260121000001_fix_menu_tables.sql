-- Fix menu tables to better support restaurant owner management and resolve inconsistencies

-- 1. Ensure menu_categories has all necessary columns and correct constraints
DO $$ 
BEGIN
    -- Add description if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'menu_categories' AND column_name = 'description') THEN
        ALTER TABLE public.menu_categories ADD COLUMN description text;
    END IF;

    -- Add is_active if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'menu_categories' AND column_name = 'is_active') THEN
        ALTER TABLE public.menu_categories ADD COLUMN is_active boolean DEFAULT true;
    END IF;

    -- Add sort_order if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'menu_categories' AND column_name = 'sort_order') THEN
        ALTER TABLE public.menu_categories ADD COLUMN sort_order integer DEFAULT 0;
    END IF;

    -- Ensure restaurant_id is UUID and NOT NULL
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'menu_categories' AND column_name = 'restaurant_id') THEN
        ALTER TABLE public.menu_categories ALTER COLUMN restaurant_id SET NOT NULL;
    END IF;
END $$;

-- 2. Ensure menu_items has all necessary columns and correct constraints
DO $$ 
BEGIN
    -- Add description if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'menu_items' AND column_name = 'description') THEN
        ALTER TABLE public.menu_items ADD COLUMN description text;
    END IF;

    -- Add image_url if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'menu_items' AND column_name = 'image_url') THEN
        ALTER TABLE public.menu_items ADD COLUMN image_url text;
    END IF;

    -- Add is_available if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'menu_items' AND column_name = 'is_available') THEN
        ALTER TABLE public.menu_items ADD COLUMN is_available boolean DEFAULT true;
    END IF;

    -- Add sort_order if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'menu_items' AND column_name = 'sort_order') THEN
        ALTER TABLE public.menu_items ADD COLUMN sort_order integer DEFAULT 0;
    END IF;

    -- Add preparation_time if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'menu_items' AND column_name = 'preparation_time') THEN
        ALTER TABLE public.menu_items ADD COLUMN preparation_time integer; -- in minutes
    END IF;

    -- Add dietary_tags if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'menu_items' AND column_name = 'dietary_tags') THEN
        ALTER TABLE public.menu_items ADD COLUMN dietary_tags text[];
    END IF;

    -- Add allergens if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'menu_items' AND column_name = 'allergens') THEN
        ALTER TABLE public.menu_items ADD COLUMN allergens text[];
    END IF;

    -- Ensure restaurant_id is NOT NULL
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'menu_items' AND column_name = 'restaurant_id') THEN
        ALTER TABLE public.menu_items ALTER COLUMN restaurant_id SET NOT NULL;
    END IF;

    -- Ensure price is numeric and NOT NULL
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'menu_items' AND column_name = 'price') THEN
        ALTER TABLE public.menu_items ALTER COLUMN price SET DATA TYPE numeric(10,2);
        ALTER TABLE public.menu_items ALTER COLUMN price SET NOT NULL;
    END IF;
END $$;

-- 3. Standardize RLS policies for Menu Management
-- We want to ensure owners can manage their own menu and public can view active menu items

-- menu_categories
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active menu categories" ON public.menu_categories;
CREATE POLICY "Public can view active menu categories" 
ON public.menu_categories FOR SELECT 
USING (is_active = true);

DROP POLICY IF EXISTS "Manage menu_categories" ON public.menu_categories;
CREATE POLICY "Manage menu_categories" 
ON public.menu_categories FOR ALL
TO authenticated
USING (
  public.is_admin() 
  OR public.is_restaurant_owner(restaurant_id)
)
WITH CHECK (
  public.is_admin() 
  OR public.is_restaurant_owner(restaurant_id)
);

-- menu_items
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view available menu items" ON public.menu_items;
CREATE POLICY "Public can view available menu items" 
ON public.menu_items FOR SELECT 
USING (is_available = true);

DROP POLICY IF EXISTS "Manage menu_items" ON public.menu_items;
CREATE POLICY "Manage menu_items" 
ON public.menu_items FOR ALL
TO authenticated
USING (
  public.is_admin() 
  OR public.is_restaurant_owner(restaurant_id)
)
WITH CHECK (
  public.is_admin() 
  OR public.is_restaurant_owner(restaurant_id)
);

-- 4. Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_menu_categories_restaurant_active ON public.menu_categories(restaurant_id, is_active);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant_available ON public.menu_items(restaurant_id, is_available);
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON public.menu_items(category_id);
