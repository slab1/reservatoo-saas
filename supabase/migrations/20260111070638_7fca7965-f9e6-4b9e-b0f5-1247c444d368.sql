-- Fix get_available_tables function to use correct column name (location instead of section)
CREATE OR REPLACE FUNCTION public.get_available_tables(
    p_location_id UUID,
    p_reservation_date DATE,
    p_reservation_time TIME,
    p_party_size INTEGER
)
RETURNS TABLE (
    table_id UUID,
    table_number TEXT,
    capacity INTEGER,
    section TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_restaurant_id UUID;
BEGIN
    SELECT rl.restaurant_id INTO v_restaurant_id
    FROM restaurant_locations rl
    WHERE rl.id = p_location_id;
    
    IF v_restaurant_id IS NULL THEN
        SELECT r.id INTO v_restaurant_id
        FROM restaurants r
        WHERE r.id = p_location_id;
    END IF;

    RETURN QUERY
    SELECT 
        t.id AS table_id,
        t.table_number,
        t.capacity,
        t.location AS section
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
            r.reservation_time BETWEEN p_reservation_time - interval '2 hours' 
            AND p_reservation_time + interval '2 hours'
        )
    )
    ORDER BY t.capacity ASC;
END;
$$;