-- Aggressive cleanup of duplicate foreign keys for reservations to resolve PGRST201 error
-- This error occurs when multiple foreign keys or potential relationships exist between the same two tables
DO $$ 
BEGIN
    -- 1. Remove redundant/ambiguous foreign keys for reservations -> restaurants
    
    -- Drop all known possible FK names for reservations -> restaurants
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'reservations_restaurant_id_fkey') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT reservations_restaurant_id_fkey;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_reservations_restaurant') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT fk_reservations_restaurant;
    END IF;

    -- Create a single, clean foreign key pointing directly to restaurants
    ALTER TABLE public.reservations 
    ADD CONSTRAINT fk_reservations_restaurant 
    FOREIGN KEY (restaurant_id) 
    REFERENCES public.restaurants(id) 
    ON DELETE CASCADE;

    -- 2. Clean up restaurant_location_id ambiguity
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'reservations_restaurant_location_id_fkey') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT reservations_restaurant_location_id_fkey;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_reservations_location') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT fk_reservations_location;
    END IF;

    -- Create a single, clean foreign key pointing directly to restaurant_locations
    ALTER TABLE public.reservations 
    ADD CONSTRAINT fk_reservations_location 
    FOREIGN KEY (restaurant_location_id) 
    REFERENCES public.restaurant_locations(id) 
    ON DELETE SET NULL;

END $$;
