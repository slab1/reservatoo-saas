
-- Standardize all reservation foreign keys for consistency and to resolve PostgREST ambiguity
DO $$ 
BEGIN
    -- 1. Restaurant
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'reservations_restaurant_id_fkey') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT reservations_restaurant_id_fkey;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_reservations_restaurant') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT fk_reservations_restaurant;
    END IF;
    ALTER TABLE public.reservations ADD CONSTRAINT fk_reservations_restaurant FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;

    -- 2. Location
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'reservations_restaurant_location_id_fkey') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT reservations_restaurant_location_id_fkey;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_reservations_location') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT fk_reservations_location;
    END IF;
    ALTER TABLE public.reservations ADD CONSTRAINT fk_reservations_location FOREIGN KEY (restaurant_location_id) REFERENCES public.restaurant_locations(id) ON DELETE SET NULL;

    -- 3. Table
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'reservations_table_id_fkey') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT reservations_table_id_fkey;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_reservations_table') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT fk_reservations_table;
    END IF;
    ALTER TABLE public.reservations ADD CONSTRAINT fk_reservations_table FOREIGN KEY (table_id) REFERENCES public.tables(id) ON DELETE SET NULL;

    -- 4. Combination
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'reservations_combination_id_fkey') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT reservations_combination_id_fkey;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_reservations_combination') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT fk_reservations_combination;
    END IF;
    ALTER TABLE public.reservations ADD CONSTRAINT fk_reservations_combination FOREIGN KEY (combination_id) REFERENCES public.table_combinations(id) ON DELETE SET NULL;

END $$;
