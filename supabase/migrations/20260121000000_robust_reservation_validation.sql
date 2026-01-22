-- Robust Reservation Validation
-- This migration introduces a unified validation function for reservations
-- handling both single tables and combinations, and replaces older triggers.
DROP TRIGGER IF EXISTS trg_validate_reservation_comprehensive ON public.reservations;
-- 0. Standardize Columns in Reservations (moved from previous migration)
DO $$ 
BEGIN
    -- Ensure combination_id exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reservations' AND column_name='combination_id') THEN
        ALTER TABLE public.reservations ADD COLUMN combination_id UUID REFERENCES public.table_combinations(id) ON DELETE SET NULL;
    END IF;

    -- Ensure customer_id exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reservations' AND column_name='customer_id') THEN
        ALTER TABLE public.reservations ADD COLUMN customer_id UUID REFERENCES auth.users(id);
    END IF;

    -- Ensure guest_count exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reservations' AND column_name='guest_count') THEN
        ALTER TABLE public.reservations ADD COLUMN guest_count INTEGER;
    END IF;

    -- Ensure party_size exists for backward compatibility
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reservations' AND column_name='party_size') THEN
        ALTER TABLE public.reservations ADD COLUMN party_size INTEGER;
    END IF;

    -- Ensure payment_status exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reservations' AND column_name='payment_status') THEN
        ALTER TABLE public.reservations ADD COLUMN payment_status TEXT DEFAULT 'pending';
    END IF;

    -- Ensure total_amount exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reservations' AND column_name='total_amount') THEN
        ALTER TABLE public.reservations ADD COLUMN total_amount DECIMAL(10,2) DEFAULT 0;
    END IF;

    -- Ensure estimated_duration is INTERVAL
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reservations' AND column_name='estimated_duration' AND data_type = 'integer') THEN
        -- We must drop the default first because Postgres can't automatically cast the default value
        ALTER TABLE public.reservations ALTER COLUMN estimated_duration DROP DEFAULT;
        ALTER TABLE public.reservations ALTER COLUMN estimated_duration TYPE INTERVAL USING (estimated_duration || ' minutes')::INTERVAL;
        ALTER TABLE public.reservations ALTER COLUMN estimated_duration SET DEFAULT '90 minutes'::INTERVAL;
    END IF;
    
    -- Sync them
    UPDATE public.reservations SET guest_count = party_size WHERE guest_count IS NULL AND party_size IS NOT NULL;
    UPDATE public.reservations SET party_size = guest_count WHERE party_size IS NULL AND guest_count IS NOT NULL;

    -- Fix table_combinations schema if needed
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='table_combinations') THEN
        -- Add name if missing
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='table_combinations' AND column_name='name') THEN
            ALTER TABLE public.table_combinations ADD COLUMN name TEXT;
            UPDATE public.table_combinations SET name = 'Combination ' || id::text WHERE name IS NULL;
            ALTER TABLE public.table_combinations ALTER COLUMN name SET NOT NULL;
        END IF;

        -- Add restaurant_id if missing
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='table_combinations' AND column_name='restaurant_id') THEN
            ALTER TABLE public.table_combinations ADD COLUMN restaurant_id UUID REFERENCES public.restaurants(id);
            -- Try to fill from location
            UPDATE public.table_combinations tc
            SET restaurant_id = rl.restaurant_id
            FROM public.restaurant_locations rl
            WHERE tc.restaurant_location_id = rl.id;
        END IF;

        -- Add table_ids if missing
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='table_combinations' AND column_name='table_ids') THEN
            ALTER TABLE public.table_combinations ADD COLUMN table_ids UUID[] DEFAULT '{}';
            
            -- Migrate from table_a_id / table_b_id if they exist
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='table_combinations' AND column_name='table_a_id') THEN
                UPDATE public.table_combinations 
                SET table_ids = ARRAY_REMOVE(ARRAY[table_a_id, table_b_id], NULL);
            END IF;
            
            ALTER TABLE public.table_combinations ALTER COLUMN table_ids SET NOT NULL;
        END IF;

        -- Add min_party_size if missing
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='table_combinations' AND column_name='min_party_size') THEN
            ALTER TABLE public.table_combinations ADD COLUMN min_party_size INTEGER DEFAULT 1;
        END IF;

        -- Add max_party_size if missing
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='table_combinations' AND column_name='max_party_size') THEN
            ALTER TABLE public.table_combinations ADD COLUMN max_party_size INTEGER;
            -- Try to estimate from tables
            UPDATE public.table_combinations tc
            SET max_party_size = (
                SELECT SUM(t.capacity) 
                FROM public.tables t 
                WHERE t.id = ANY(tc.table_ids)
            );
            UPDATE public.table_combinations SET max_party_size = 2 WHERE max_party_size IS NULL;
        END IF;
    END IF;
END $$;

-- 1. Create the unified validation function
CREATE OR REPLACE FUNCTION public.validate_reservation_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_table_ids UUID[];
    v_min_party INTEGER;
    v_max_party INTEGER;
    v_conflict_id UUID;
    v_duration INTERVAL;
BEGIN
    -- Set default duration if not provided
    v_duration := COALESCE(NEW.estimated_duration, '90 minutes'::INTERVAL);

    -- 1. Identify all involved tables and capacity limits
    IF NEW.combination_id IS NOT NULL THEN
        SELECT table_ids, min_party_size, max_party_size 
        INTO v_table_ids, v_min_party, v_max_party
        FROM public.table_combinations 
        WHERE id = NEW.combination_id AND is_active = true;

        IF v_table_ids IS NULL THEN
            RAISE EXCEPTION 'Invalid or inactive table combination: %', NEW.combination_id;
        END IF;
    ELSIF NEW.table_id IS NOT NULL THEN
        SELECT ARRAY[id], 1, capacity
        INTO v_table_ids, v_min_party, v_max_party
        FROM public.tables
        WHERE id = NEW.table_id AND is_available = true;

        IF v_table_ids IS NULL THEN
            RAISE EXCEPTION 'Invalid or unavailable table: %', NEW.table_id;
        END IF;
    ELSE
        -- If neither is provided, we can't validate capacity or overlaps properly.
        -- Depending on requirements, we might allow this or raise an error.
        -- For now, let's assume one must be provided.
        RAISE EXCEPTION 'Reservation must specify either a table or a combination.';
    END IF;

    -- 2. Validate Guest Count
    IF NEW.guest_count < v_min_party THEN
        RAISE EXCEPTION 'Guest count (%) is below minimum party size (%)', NEW.guest_count, v_min_party;
    END IF;

    IF NEW.guest_count > v_max_party THEN
        RAISE EXCEPTION 'Guest count (%) exceeds maximum capacity (%)', NEW.guest_count, v_max_party;
    END IF;

    -- 3. Check for Overlapping Reservations
    -- We look for any reservation that:
    -- a) Uses the same table_id
    -- b) Uses a combination that includes any of our involved tables
    -- c) Our table is part of a combination used by another reservation
    
    SELECT id INTO v_conflict_id
    FROM public.reservations
    WHERE id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::UUID)
    AND reservation_date = NEW.reservation_date
    AND status NOT IN ('cancelled', 'no_show', 'completed')
    AND (
        -- Case A: Direct table conflict
        (table_id = ANY(v_table_ids))
        OR 
        -- Case B: Combination conflict (our tables are in their combination)
        (combination_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.table_combinations tc 
            WHERE tc.id = combination_id 
            AND tc.table_ids && v_table_ids -- Overlap operator for arrays
        ))
        OR
        -- Case C: We are a combination and they are a table that is in our combination
        (NEW.combination_id IS NOT NULL AND table_id = ANY(v_table_ids))
    )
    AND (NEW.reservation_time, NEW.reservation_time + v_duration) OVERLAPS 
        (reservation_time, reservation_time + COALESCE(estimated_duration, '90 minutes'::INTERVAL))
    LIMIT 1;

    IF v_conflict_id IS NOT NULL THEN
        RAISE EXCEPTION 'Table(s) are already reserved for this time period.';
    END IF;

    -- Ensure party_size is synced for backward compatibility
    NEW.party_size := NEW.guest_count;

    RETURN NEW;
END;
$$;

-- 2. Update Triggers on Reservations table
-- Remove old triggers first
DROP TRIGGER IF EXISTS trg_validate_reservation_guest_count ON public.reservations;
DROP TRIGGER IF EXISTS trg_handle_booking_conflicts ON public.reservations;

-- Create the new unified trigger
CREATE TRIGGER trg_validate_reservation_comprehensive
BEFORE INSERT OR UPDATE ON public.reservations
FOR EACH ROW
EXECUTE FUNCTION public.validate_reservation_request();

-- 3. Enhance get_available_tables_enhanced to use the same logic
CREATE OR REPLACE FUNCTION public.get_available_tables_enhanced(
    p_location_id UUID,
    p_reservation_date DATE,
    p_reservation_time TIME,
    p_party_size INTEGER,
    p_duration_minutes INTEGER DEFAULT 90
)
RETURNS TABLE (
    id UUID,
    combination_id UUID,
    table_number TEXT,
    capacity INTEGER,
    section TEXT,
    is_preferred BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_restaurant_id UUID;
    v_duration INTERVAL;
BEGIN
    v_duration := (p_duration_minutes || ' minutes')::INTERVAL;
    
    -- Find restaurant_id from location
    SELECT rl.restaurant_id INTO v_restaurant_id FROM restaurant_locations rl WHERE rl.id = p_location_id;
    IF v_restaurant_id IS NULL THEN
        -- Fallback: check if p_location_id is actually a restaurant_id
        SELECT r.id INTO v_restaurant_id FROM restaurants r WHERE r.id = p_location_id;
    END IF;

    -- 1. Single tables
    RETURN QUERY
    SELECT 
        t.id, 
        NULL::UUID, 
        t.table_number, 
        t.capacity, 
        t.section, 
        false
    FROM tables t
    WHERE (t.restaurant_location_id = p_location_id OR t.restaurant_id = v_restaurant_id)
    AND t.is_available = true
    AND p_party_size <= t.capacity
    AND NOT EXISTS (
        SELECT 1 FROM reservations r
        WHERE r.reservation_date = p_reservation_date
        AND r.status NOT IN ('cancelled', 'no_show', 'completed')
        AND (
            r.table_id = t.id 
            OR (r.combination_id IS NOT NULL AND EXISTS (
                SELECT 1 FROM public.table_combinations tc_inner 
                WHERE tc_inner.id = r.combination_id AND t.id = ANY(tc_inner.table_ids)
            ))
        )
        AND (r.reservation_time, r.reservation_time + COALESCE(r.estimated_duration, '90 minutes'::INTERVAL)) OVERLAPS 
            (p_reservation_time, p_reservation_time + v_duration)
    );

    -- 2. Combinations
    RETURN QUERY
    SELECT 
        tc.id as id, 
        tc.id as combination_id, 
        tc.name as table_number, 
        tc.max_party_size as capacity, 
        'Combined'::TEXT as section, 
        true as is_preferred
    FROM public.table_combinations tc
    WHERE tc.restaurant_id = v_restaurant_id 
    AND tc.is_active = true
    AND p_party_size >= tc.min_party_size 
    AND p_party_size <= tc.max_party_size
    AND NOT EXISTS (
        -- Check if ANY of the tables in this combination are reserved
        SELECT 1 FROM public.reservations r
        WHERE r.reservation_date = p_reservation_date
        AND r.status NOT IN ('cancelled', 'no_show', 'completed')
        AND (
            r.table_id = ANY(tc.table_ids)
            OR (r.combination_id IS NOT NULL AND EXISTS (
                SELECT 1 FROM public.table_combinations rtc 
                WHERE rtc.id = r.combination_id AND rtc.table_ids && tc.table_ids
            ))
        )
        AND (r.reservation_time, r.reservation_time + COALESCE(r.estimated_duration, '90 minutes'::INTERVAL)) OVERLAPS 
            (p_reservation_time, p_reservation_time + v_duration)
    );
END;
