-- Drop existing variants to avoid return type mismatches
DROP FUNCTION IF EXISTS public.get_available_tables_enhanced(UUID, DATE, TIME, INTEGER, INTEGER);
DROP FUNCTION IF EXISTS public.get_available_tables_enhanced(UUID, DATE, TIME, INTEGER);
DROP FUNCTION IF EXISTS public.get_available_tables_enhanced(UUID, DATE, TEXT, INTEGER, INTEGER);
DROP FUNCTION IF EXISTS public.get_available_tables_enhanced(UUID, DATE, TEXT, INTEGER);
DROP FUNCTION IF EXISTS public.get_available_tables_enhanced(UUID, DATE, TIME, INTEGER, INTERVAL);

-- Create get_available_tables_enhanced function
CREATE OR REPLACE FUNCTION public.get_available_tables_enhanced(
    p_location_id UUID,
    p_reservation_date DATE,
    p_reservation_time TIME,
    p_party_size INTEGER,
    p_duration_minutes INTEGER DEFAULT 90
)
RETURNS TABLE (    id UUID,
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
    
    -- Find restaurant_id from location or restaurant ID
    SELECT rl.restaurant_id INTO v_restaurant_id
    FROM restaurant_locations rl
    WHERE rl.id = p_location_id;
    
    IF v_restaurant_id IS NULL THEN
        SELECT r.id INTO v_restaurant_id
        FROM restaurants r
        WHERE r.id = p_location_id;
    END IF;

    -- 1. Get single available tables
    RETURN QUERY
    SELECT 
        t.id AS id,
        NULL::UUID AS combination_id,
        t.table_number,
        t.capacity AS capacity,
        t.section,
        false AS is_preferred
    FROM tables t
    WHERE (t.restaurant_location_id = p_location_id 
           OR (t.restaurant_location_id IS NULL AND t.restaurant_id = v_restaurant_id)
           OR t.restaurant_id = p_location_id)
    AND t.capacity >= p_party_size
    AND t.is_available = true
    AND NOT EXISTS (
        SELECT 1 FROM reservations r
        WHERE r.table_id = t.id
        AND r.reservation_date = p_reservation_date
        AND r.status NOT IN ('cancelled', 'no_show', 'completed')
        AND (
            (r.reservation_time, r.reservation_time + COALESCE(r.estimated_duration, interval '90 minutes')) OVERLAPS
            (p_reservation_time, p_reservation_time + v_duration)
        )
    )
    AND NOT EXISTS (
        SELECT 1 FROM reservations r
        JOIN table_combinations tc ON r.combination_id = tc.id
        WHERE t.id = ANY(tc.table_ids)
        AND r.reservation_date = p_reservation_date
        AND r.status NOT IN ('cancelled', 'no_show', 'completed')
        AND (
            (r.reservation_time, r.reservation_time + COALESCE(r.estimated_duration, interval '90 minutes')) OVERLAPS
            (p_reservation_time, p_reservation_time + v_duration)
        )
    );

    -- 2. Get available combinations
    RETURN QUERY
    SELECT 
        t.id AS id,
        tc.id AS combination_id,
        tc.name AS table_number,
        tc.max_party_size AS capacity,
        'Combined'::TEXT AS section,
        true AS is_preferred
    FROM table_combinations tc
    CROSS JOIN unnest(tc.table_ids) AS tid
    JOIN tables t ON t.id = tid
    WHERE tc.restaurant_id = v_restaurant_id
    AND tc.is_active = true
    AND tc.min_party_size <= p_party_size
    AND tc.max_party_size >= p_party_size
    AND NOT EXISTS (
        SELECT 1 FROM reservations r
        WHERE (r.table_id = ANY(tc.table_ids) OR r.combination_id = tc.id)
        AND r.reservation_date = p_reservation_date
        AND r.status NOT IN ('cancelled', 'no_show', 'completed')
        AND (
            (r.reservation_time, r.reservation_time + COALESCE(r.estimated_duration, interval '90 minutes')) OVERLAPS
            (p_reservation_time, p_reservation_time + v_duration)
        )
    );
END;
$$;
