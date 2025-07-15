-- Fix critical schema issues with better error handling

-- 1. Fix menu_items.restaurant_id to be UUID instead of TEXT (only if needed)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'menu_items' 
        AND column_name = 'restaurant_id' 
        AND data_type = 'text'
    ) THEN
        ALTER TABLE public.menu_items 
        ALTER COLUMN restaurant_id TYPE uuid USING restaurant_id::uuid;
    END IF;
END $$;

-- 2. Add missing foreign key constraints (with existence checks)
DO $$
BEGIN
    -- menu_items -> restaurants
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_menu_items_restaurant'
    ) THEN
        ALTER TABLE public.menu_items 
        ADD CONSTRAINT fk_menu_items_restaurant 
        FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;
    END IF;

    -- menu_items -> menu_categories  
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_menu_items_category'
    ) THEN
        ALTER TABLE public.menu_items 
        ADD CONSTRAINT fk_menu_items_category 
        FOREIGN KEY (category_id) REFERENCES public.menu_categories(id) ON DELETE SET NULL;
    END IF;

    -- reservations -> auth.users
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_reservations_user'
    ) THEN
        ALTER TABLE public.reservations 
        ADD CONSTRAINT fk_reservations_user 
        FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;

    -- reservations -> restaurant_locations
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_reservations_location'
    ) THEN
        ALTER TABLE public.reservations 
        ADD CONSTRAINT fk_reservations_location 
        FOREIGN KEY (restaurant_location_id) REFERENCES public.restaurant_locations(id) ON DELETE SET NULL;
    END IF;

    -- restaurant_locations -> restaurants
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_restaurant_locations_restaurant'
    ) THEN
        ALTER TABLE public.restaurant_locations 
        ADD CONSTRAINT fk_restaurant_locations_restaurant 
        FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 3. Create performance indexes if they don't exist
CREATE INDEX IF NOT EXISTS idx_reservations_date_time ON public.reservations(reservation_date, reservation_time);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON public.reservations(status);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant ON public.menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON public.menu_items(category_id);
CREATE INDEX IF NOT EXISTS idx_restaurant_reviews_restaurant ON public.restaurant_reviews(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_restaurant_reviews_rating ON public.restaurant_reviews(rating);
CREATE INDEX IF NOT EXISTS idx_loyalty_points_user ON public.loyalty_points(user_id);

-- 4. Add data integrity constraints if they don't exist
DO $$
BEGIN
    -- Rating range check
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'check_rating_range'
    ) THEN
        ALTER TABLE public.restaurant_reviews 
        ADD CONSTRAINT check_rating_range 
        CHECK (rating >= 1 AND rating <= 5);
    END IF;

    -- Party size check
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'check_party_size'
    ) THEN
        ALTER TABLE public.reservations 
        ADD CONSTRAINT check_party_size 
        CHECK (party_size > 0 AND party_size <= 20);
    END IF;

    -- Table capacity check
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'check_table_capacity'
    ) THEN
        ALTER TABLE public.tables 
        ADD CONSTRAINT check_table_capacity 
        CHECK (capacity > 0 AND capacity <= 50);
    END IF;
END $$;