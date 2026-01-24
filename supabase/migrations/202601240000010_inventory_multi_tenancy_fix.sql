-- Migration to fix inventory multi-tenancy and pain points
-- This migration ensures that all inventory-related tables are properly isolated by restaurant_id
-- and follows best practices for constraints and indexes.

DO $$ 
BEGIN
    -- 1. FIX INGREDIENTS TABLE
    -- Add restaurant_id to ingredients if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ingredients' AND column_name = 'restaurant_id') THEN
        ALTER TABLE public.ingredients ADD COLUMN restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE;
    END IF;

    -- Add category if it doesn't exist (used in API but might be missing in some environments)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ingredients' AND column_name = 'category') THEN
        ALTER TABLE public.ingredients ADD COLUMN category TEXT;
    END IF;

    -- Add is_active if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ingredients' AND column_name = 'is_active') THEN
        ALTER TABLE public.ingredients ADD COLUMN is_active BOOLEAN DEFAULT true;
    END IF;

    -- 2. FIX STOCK_LEVELS TABLE
    -- Ensure restaurant_id is NOT NULL and has a foreign key
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'stock_levels' AND column_name = 'restaurant_id') THEN
        -- We don't SET NOT NULL yet to avoid failing if there's existing data without restaurant_id
        -- But we ensure the FK exists
        IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'stock_levels_restaurant_id_fkey') THEN
            ALTER TABLE public.stock_levels ADD CONSTRAINT stock_levels_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;
        END IF;
    END IF;

    -- 3. FIX STOCK_TRANSACTIONS TABLE
    -- Add restaurant_id to stock_transactions for easier filtering and RLS
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'stock_transactions' AND column_name = 'restaurant_id') THEN
        ALTER TABLE public.stock_transactions ADD COLUMN restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE;
    END IF;

    -- Add foreign key for created_by to profiles
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'stock_transactions_created_by_fkey') THEN
        ALTER TABLE public.stock_transactions ADD CONSTRAINT stock_transactions_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;
    END IF;

    -- 4. PERFORMANCE OPTIMIZATION (INDEXES)
    -- Ingredients indexes
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_ingredients_restaurant_id') THEN
        CREATE INDEX idx_ingredients_restaurant_id ON public.ingredients(restaurant_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_ingredients_name') THEN
        CREATE INDEX idx_ingredients_name ON public.ingredients(name);
    END IF;

    -- Stock levels indexes
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_stock_levels_restaurant_id') THEN
        CREATE INDEX idx_stock_levels_restaurant_id ON public.stock_levels(restaurant_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_stock_levels_location_id') THEN
        CREATE INDEX idx_stock_levels_location_id ON public.stock_levels(location_id);
    END IF;

    -- Stock transactions indexes
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_stock_transactions_restaurant_id') THEN
        CREATE INDEX idx_stock_transactions_restaurant_id ON public.stock_transactions(restaurant_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_stock_transactions_created_at') THEN
        CREATE INDEX idx_stock_transactions_created_at ON public.stock_transactions(created_at DESC);
    END IF;

END $$;

-- 5. ENABLE RLS AND ADD POLICIES
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_transactions ENABLE ROW LEVEL SECURITY;

-- Ingredients Policies
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Restaurant owners can manage ingredients' AND tablename = 'ingredients') THEN
        CREATE POLICY "Restaurant owners can manage ingredients" ON public.ingredients
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM public.restaurants r 
                WHERE r.id = ingredients.restaurant_id 
                AND r.admin_id = auth.uid()
            )
        );
    END IF;
END $$;

-- Stock Levels Policies
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Restaurant owners can manage stock levels' AND tablename = 'stock_levels') THEN
        CREATE POLICY "Restaurant owners can manage stock levels" ON public.stock_levels
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM public.restaurants r 
                WHERE r.id = stock_levels.restaurant_id 
                AND r.admin_id = auth.uid()
            )
        );
    END IF;
END $$;

-- Stock Transactions Policies
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Restaurant owners can manage stock transactions' AND tablename = 'stock_transactions') THEN
        CREATE POLICY "Restaurant owners can manage stock transactions" ON public.stock_transactions
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM public.restaurants r 
                WHERE r.id = stock_transactions.restaurant_id 
                AND r.admin_id = auth.uid()
            )
        );
    END IF;
END $$;
