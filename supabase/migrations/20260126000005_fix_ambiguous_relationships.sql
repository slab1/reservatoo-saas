
-- Migration to fix relationships for special_events and reservations
-- This resolves PostgREST embedding errors and missing relationships

DO $$
BEGIN
    -- 1. Fix special_events -> location_id relationship
    -- Check if column exists, add if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'special_events' AND column_name = 'location_id') THEN
        ALTER TABLE public.special_events ADD COLUMN location_id UUID REFERENCES public.restaurant_locations(id);
    END IF;

    -- Ensure explicit foreign key constraint for PostgREST detection
    -- Drop existing if it might be malformed
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'special_events_location_id_fkey') THEN
        ALTER TABLE public.special_events DROP CONSTRAINT special_events_location_id_fkey;
    END IF;

    -- Re-add with clear reference
    ALTER TABLE public.special_events 
    ADD CONSTRAINT special_events_location_id_fkey 
    FOREIGN KEY (location_id) 
    REFERENCES public.restaurant_locations(id)
    ON DELETE SET NULL;

    -- 2. Fix ambiguous relationships for reservations -> restaurant_id
    -- PostgREST gets confused if multiple paths exist (e.g., direct FK vs via other tables)
    -- We already cleaned this up in a previous migration, but let's double check and ensure 
    -- only ONE clear path exists for 'restaurant' embedding.
    
    -- Ensure the primary FK is named standardly for detection
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'reservations_restaurant_id_fkey') THEN
        -- This is the standard one, keep it or recreate to be sure
        ALTER TABLE public.reservations DROP CONSTRAINT reservations_restaurant_id_fkey;
    END IF;

    ALTER TABLE public.reservations 
    ADD CONSTRAINT reservations_restaurant_id_fkey 
    FOREIGN KEY (restaurant_id) 
    REFERENCES public.restaurants(id) 
    ON DELETE CASCADE;

    -- 3. Fix potential ambiguous relationship for reservations -> restaurant_location_id
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'reservations_restaurant_location_id_fkey') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT reservations_restaurant_location_id_fkey;
    END IF;

    ALTER TABLE public.reservations 
    ADD CONSTRAINT reservations_restaurant_location_id_fkey 
    FOREIGN KEY (restaurant_location_id) 
    REFERENCES public.restaurant_locations(id) 
    ON DELETE SET NULL;

    -- 4. Fix special_events -> user_id relationship
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'special_events_user_id_fkey') THEN
        ALTER TABLE public.special_events DROP CONSTRAINT special_events_user_id_fkey;
    END IF;

    ALTER TABLE public.special_events 
    ADD CONSTRAINT special_events_user_id_fkey 
    FOREIGN KEY (user_id) 
    REFERENCES public.profiles(id) 
    ON DELETE SET NULL;

END $$;

-- 4. Refresh schema cache hints (comment only, requires restart/notify usually, but explicit FKs help)
COMMENT ON CONSTRAINT special_events_location_id_fkey ON public.special_events IS 'Link to restaurant location';
COMMENT ON CONSTRAINT reservations_restaurant_id_fkey ON public.reservations IS 'Direct link to restaurant';
