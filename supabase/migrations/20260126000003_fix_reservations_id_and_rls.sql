
-- Migration to fix reservations table and RLS policies
-- Standardizes user_id and customer_id usage and fixes RLS access

DO $$
BEGIN
    -- 1. Ensure user_id column exists on reservations
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reservations' AND column_name='user_id') THEN
        ALTER TABLE public.reservations ADD COLUMN user_id UUID REFERENCES auth.users(id);
    END IF;

    -- 2. Ensure customer_id column exists on reservations (should already exist)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reservations' AND column_name='customer_id') THEN
        ALTER TABLE public.reservations ADD COLUMN customer_id UUID REFERENCES auth.users(id);
    END IF;

    -- 3. Sync existing data
    UPDATE public.reservations SET user_id = customer_id WHERE user_id IS NULL AND customer_id IS NOT NULL;
    UPDATE public.reservations SET customer_id = user_id WHERE customer_id IS NULL AND user_id IS NOT NULL;

END $$;

-- 4. Create trigger to keep user_id and customer_id in sync
CREATE OR REPLACE FUNCTION public.sync_reservation_user_ids()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.user_id IS NULL AND NEW.customer_id IS NOT NULL THEN
        NEW.user_id := NEW.customer_id;
    ELSIF NEW.customer_id IS NULL AND NEW.user_id IS NOT NULL THEN
        NEW.customer_id := NEW.user_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_reservation_user_ids ON public.reservations;
CREATE TRIGGER trg_sync_reservation_user_ids
    BEFORE INSERT OR UPDATE ON public.reservations
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_reservation_user_ids();

-- 5. Fix RLS Policies for reservations
-- We drop and recreate them to ensure they use the correct columns and logic

DROP POLICY IF EXISTS "Users can view their own reservations" ON public.reservations;
CREATE POLICY "Users can view their own reservations" ON public.reservations
    FOR SELECT USING (
        auth.uid() = customer_id 
        OR auth.uid() = user_id 
        OR public.is_admin()
    );

DROP POLICY IF EXISTS "Users can insert their own reservations" ON public.reservations;
CREATE POLICY "Users can insert their own reservations" ON public.reservations
    FOR INSERT WITH CHECK (
        auth.uid() = customer_id 
        OR auth.uid() = user_id
    );

DROP POLICY IF EXISTS "Users can update their own reservations" ON public.reservations;
CREATE POLICY "Users can update their own reservations" ON public.reservations
    FOR UPDATE USING (
        auth.uid() = customer_id 
        OR auth.uid() = user_id 
        OR public.is_admin()
    );

-- 6. Ensure profiles are viewable for joins
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles
    FOR SELECT USING (true);
