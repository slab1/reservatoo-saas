-- Master Schema Repair and Standardization
-- This migration ensures all core tables exist, columns are standardized, and functions are fixed.

-- 1. Core Tables Creation (if missing)
CREATE TABLE IF NOT EXISTS public.restaurants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    cuisine_type TEXT,
    rating DECIMAL DEFAULT 0,
    review_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    admin_id UUID REFERENCES auth.users(id),
    auto_confirm_bookings BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.restaurant_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    name TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    phone_number TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    restaurant_location_id UUID REFERENCES public.restaurant_locations(id) ON DELETE CASCADE,
    table_number TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    min_party_size INTEGER DEFAULT 1,
    max_party_size INTEGER,
    section TEXT,
    is_available BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    restaurant_location_id UUID REFERENCES public.restaurant_locations(id) ON DELETE CASCADE,
    table_id UUID REFERENCES public.tables(id) ON DELETE SET NULL,
    combination_id UUID,
    customer_id UUID REFERENCES auth.users(id),
    reservation_date DATE NOT NULL,
    reservation_time TIME NOT NULL,
    guest_count INTEGER NOT NULL,
    party_size INTEGER, -- Backward compatibility
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no_show')),
    estimated_duration INTERVAL DEFAULT '90 minutes'::INTERVAL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.waitlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    restaurant_location_id UUID REFERENCES public.restaurant_locations(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES auth.users(id),
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    party_size INTEGER NOT NULL CHECK (party_size > 0),
    status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'seated', 'cancelled', 'no_show')),
    join_time TIMESTAMPTZ DEFAULT now(),
    seated_time TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.chef_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chef_id UUID NOT NULL, -- Could reference a profiles table if chefs are users
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    booking_date DATE NOT NULL,
    booking_time TIME NOT NULL,
    duration INTEGER DEFAULT 60, -- minutes
    guest_count INTEGER NOT NULL,
    location TEXT NOT NULL,
    special_requests TEXT,
    menu_description TEXT,
    total_amount DECIMAL(10,2) DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
    payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded')),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Standardize Columns in Reservations
DO $$ 
BEGIN
    -- Ensure combination_id exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reservations' AND column_name='combination_id') THEN
        ALTER TABLE public.reservations ADD COLUMN combination_id UUID;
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

    -- Ensure estimated_duration is INTERVAL
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reservations' AND column_name='estimated_duration' AND data_type = 'integer') THEN
        ALTER TABLE public.reservations ALTER COLUMN estimated_duration TYPE INTERVAL USING (estimated_duration || ' minutes')::INTERVAL;
    END IF;
    
    -- Sync them
    UPDATE public.reservations SET guest_count = party_size WHERE guest_count IS NULL AND party_size IS NOT NULL;
    UPDATE public.reservations SET party_size = guest_count WHERE party_size IS NULL AND guest_count IS NOT NULL;

    -- 4. Sample Data for Testing (only if tables is empty)
    IF NOT EXISTS (SELECT 1 FROM public.tables LIMIT 1) THEN
        INSERT INTO public.restaurants (id, name, cuisine_type, is_active)
        VALUES ('00000000-0000-0000-0000-000000000001', 'Test Restaurant', 'International', true)
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO public.restaurant_locations (id, restaurant_id, name, address, city, is_active)
        VALUES ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Main Branch', '123 Main St', 'London', true)
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO public.tables (restaurant_id, restaurant_location_id, table_number, capacity, min_party_size, max_party_size, section)
        VALUES 
            ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', '1', 2, 1, 2, 'Main'),
            ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', '2', 2, 1, 2, 'Main'),
            ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', '3', 4, 2, 4, 'Main'),
            ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', '4', 6, 4, 6, 'Patio');

        INSERT INTO public.table_combinations (restaurant_id, name, table_ids, min_party_size, max_party_size)
        SELECT 
            '00000000-0000-0000-0000-000000000001', 
            'Tables 1 & 2', 
            ARRAY[t1.id, t2.id], 
            2, 
            4
        FROM public.tables t1, public.tables t2
        WHERE t1.table_number = '1' AND t2.table_number = '2';
    END IF;
END $$;

-- 3. Fix Functions and Overloads

-- Drop ALL known overloads for get_available_tables_enhanced
DROP FUNCTION IF EXISTS public.get_available_tables_enhanced(UUID, DATE, TIME, INTEGER, INTEGER);
DROP FUNCTION IF EXISTS public.get_available_tables_enhanced(UUID, DATE, TIME, INTEGER);
DROP FUNCTION IF EXISTS public.get_available_tables_enhanced(UUID, DATE, TEXT, INTEGER, INTEGER);
DROP FUNCTION IF EXISTS public.get_available_tables_enhanced(UUID, DATE, TEXT, INTEGER);
DROP FUNCTION IF EXISTS public.get_available_tables_enhanced(UUID, DATE, TIME, INTEGER, INTERVAL);
DROP FUNCTION IF EXISTS public.get_available_tables_enhanced(UUID, DATE, TIME, INTEGER, INTEGER) CASCADE;

-- Re-create get_available_tables_enhanced with correct COALESCE and interval handling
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
    
    -- Find restaurant_id
    SELECT rl.restaurant_id INTO v_restaurant_id FROM restaurant_locations rl WHERE rl.id = p_location_id;
    IF v_restaurant_id IS NULL THEN
        SELECT r.id INTO v_restaurant_id FROM restaurants r WHERE r.id = p_location_id;
    END IF;

    -- 1. Single tables
    RETURN QUERY
    SELECT 
        t.id, NULL::UUID, t.table_number, t.capacity, t.section, false
    FROM tables t
    WHERE (t.restaurant_location_id = p_location_id OR t.restaurant_id = v_restaurant_id OR t.restaurant_id = p_location_id)
    AND t.capacity >= p_party_size AND t.is_available = true
    AND NOT EXISTS (
        SELECT 1 FROM reservations r
        WHERE r.table_id = t.id AND r.reservation_date = p_reservation_date
        AND r.status NOT IN ('cancelled', 'no_show', 'completed')
        AND (r.reservation_time, r.reservation_time + COALESCE(r.estimated_duration, interval '90 minutes')) OVERLAPS (p_reservation_time, p_reservation_time + v_duration)
    )
    AND NOT EXISTS (
        SELECT 1 FROM reservations r
        JOIN table_combinations tc ON r.combination_id = tc.id
        WHERE t.id = ANY(tc.table_ids) AND r.reservation_date = p_reservation_date
        AND r.status NOT IN ('cancelled', 'no_show', 'completed')
        AND (r.reservation_time, r.reservation_time + COALESCE(r.estimated_duration, interval '90 minutes')) OVERLAPS (p_reservation_time, p_reservation_time + v_duration)
    );

    -- 2. Combinations
    RETURN QUERY
    SELECT 
        NULL::UUID, tc.id, tc.name, tc.max_party_size, 'Combined'::TEXT, true
    FROM table_combinations tc
    WHERE tc.restaurant_id = v_restaurant_id AND tc.is_active = true
    AND tc.min_party_size <= p_party_size AND tc.max_party_size >= p_party_size
    AND NOT EXISTS (
        SELECT 1 FROM reservations r
        WHERE (r.table_id = ANY(tc.table_ids) OR r.combination_id = tc.id)
        AND r.reservation_date = p_reservation_date
        AND r.status NOT IN ('cancelled', 'no_show', 'completed')
        AND (r.reservation_time, r.reservation_time + COALESCE(r.estimated_duration, interval '90 minutes')) OVERLAPS (p_reservation_time, p_reservation_time + v_duration)
    );
END;
$$;

-- Fix check_table_availability with correct COALESCE
CREATE OR REPLACE FUNCTION public.check_table_availability(
    p_restaurant_id UUID,
    p_reservation_date DATE,
    p_reservation_time TIME,
    p_party_size INTEGER,
    p_duration INTERVAL DEFAULT '90 minutes'::INTERVAL
)
RETURNS TABLE (table_id UUID, capacity INTEGER)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    RETURN QUERY
    SELECT t.id, t.capacity FROM tables t
    WHERE t.restaurant_id = p_restaurant_id AND t.is_available = true
    AND t.min_party_size <= p_party_size AND t.max_party_size >= p_party_size
    AND NOT EXISTS (
        SELECT 1 FROM reservations b
        WHERE b.table_id = t.id AND b.reservation_date = p_reservation_date
        AND b.status NOT IN ('cancelled', 'no_show', 'completed')
        AND (b.reservation_time, b.reservation_time + COALESCE(b.estimated_duration, interval '90 minutes')) OVERLAPS (p_reservation_time, p_reservation_time + p_duration)
    )
    ORDER BY t.capacity ASC;
END;
$$;

-- Fix handle_booking_conflicts trigger function
CREATE OR REPLACE FUNCTION public.handle_booking_conflicts()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE conflict_count INTEGER; v_table_ids UUID[];
BEGIN
    IF NEW.combination_id IS NOT NULL THEN
        SELECT table_ids INTO v_table_ids FROM public.table_combinations WHERE id = NEW.combination_id;
    ELSE
        v_table_ids := ARRAY[NEW.table_id];
    END IF;

    SELECT COUNT(*) INTO conflict_count FROM reservations b
    WHERE b.id <> NEW.id AND b.reservation_date = NEW.reservation_date
    AND b.status NOT IN ('cancelled', 'no_show', 'completed')
    AND (b.table_id = ANY(v_table_ids) OR (b.combination_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.table_combinations tc WHERE tc.id = b.combination_id AND EXISTS (SELECT 1 FROM unnest(tc.table_ids) AS tid WHERE tid = ANY(v_table_ids))
    )))
    AND (NEW.reservation_time, NEW.reservation_time + COALESCE(NEW.estimated_duration, interval '90 minutes')) OVERLAPS (b.reservation_time, b.reservation_time + COALESCE(b.estimated_duration, interval '90 minutes'));

    IF conflict_count > 0 THEN RAISE EXCEPTION 'Booking conflict detected'; END IF;
    RETURN NEW;
END;
$$;
