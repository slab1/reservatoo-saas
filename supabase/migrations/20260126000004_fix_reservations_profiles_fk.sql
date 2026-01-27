
-- Migration to fix reservations foreign keys to profiles
-- This allows PostgREST to correctly join with the profiles table

DO $$
BEGIN
    -- 1. Clean up user_id foreign keys
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_reservations_user') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT fk_reservations_user;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'reservations_user_id_fkey') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT reservations_user_id_fkey;
    END IF;

    -- 2. Clean up customer_id foreign keys
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'reservations_customer_id_fkey') THEN
        ALTER TABLE public.reservations DROP CONSTRAINT reservations_customer_id_fkey;
    END IF;

    -- 3. Add clean foreign keys pointing to public.profiles
    -- This is essential for the join in getReservationById to work
    ALTER TABLE public.reservations
    ADD CONSTRAINT fk_reservations_customer_profile
    FOREIGN KEY (customer_id)
    REFERENCES public.profiles(id)
    ON DELETE CASCADE;

    ALTER TABLE public.reservations
    ADD CONSTRAINT fk_reservations_user_profile
    FOREIGN KEY (user_id)
    REFERENCES public.profiles(id)
    ON DELETE CASCADE;

END $$;

-- 4. Update RLS policies to be even more robust
-- Ensure that users can see their reservations regardless of which ID is populated
DROP POLICY IF EXISTS "Users can view their own reservations" ON public.reservations;
CREATE POLICY "Users can view their own reservations" ON public.reservations
    FOR SELECT USING (
        auth.uid() = customer_id 
        OR auth.uid() = user_id 
        OR public.is_admin()
    );

-- 5. Ensure profiles table is accessible for joins
-- This is critical for the query: user:customer_id (first_name, last_name, etc.)
DROP POLICY IF EXISTS "Allow users to view profiles for joins" ON public.profiles;
CREATE POLICY "Allow users to view profiles for joins" ON public.profiles
    FOR SELECT USING (true);
