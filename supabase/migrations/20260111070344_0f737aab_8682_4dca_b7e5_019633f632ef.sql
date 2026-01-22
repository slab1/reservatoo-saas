-- Fix Pain Points Migration (Corrected)

-- 1. Create availability_rules table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.availability_rules (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
    rule_type TEXT NOT NULL CHECK (rule_type IN ('blackout', 'special_hours', 'capacity_modifier')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    modification JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.availability_rules ENABLE ROW LEVEL SECURITY;

-- Create policies for availability_rules
CREATE POLICY "Public can view availability rules"
ON public.availability_rules FOR SELECT USING (true);

CREATE POLICY "Restaurant owners can manage availability rules"
ON public.availability_rules FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.restaurants r
        WHERE r.id = availability_rules.restaurant_id
        AND r.admin_id = auth.uid()
    )
);

-- 2. Update existing tables to link restaurant_location_id based on restaurant_id
UPDATE public.tables t
SET restaurant_location_id = (
    SELECT rl.id
    FROM public.restaurant_locations rl
    WHERE rl.restaurant_id = t.restaurant_id
    LIMIT 1
)
WHERE t.restaurant_location_id IS NULL
AND EXISTS (
    SELECT 1 FROM public.restaurant_locations rl
    WHERE rl.restaurant_id = t.restaurant_id
);

-- 3. Create or replace get_available_tables function with restaurant_id fallback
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
    -- First try to get restaurant_id from the location
    SELECT rl.restaurant_id INTO v_restaurant_id
    FROM restaurant_locations rl
    WHERE rl.id = p_location_id;
    
    -- If location not found, check if p_location_id is actually a restaurant_id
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
        t.section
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

-- 4. Add coordinates to existing restaurant_locations (using POINT type correctly)
UPDATE public.restaurant_locations
SET coordinates = 
    CASE 
        WHEN address->>'city' = 'San Francisco' THEN point(-122.4194, 37.7749)
        WHEN address->>'city' = 'New York' THEN point(-74.0060, 40.7128)
        WHEN address->>'city' = 'Los Angeles' THEN point(-118.2437, 34.0522)
        ELSE point(-118.0 - random() * 5, 37.0 + random() * 10)
    END
WHERE coordinates IS NULL;

-- 5. Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_tables_restaurant_location_id ON public.tables(restaurant_location_id);
CREATE INDEX IF NOT EXISTS idx_tables_restaurant_id ON public.tables(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_availability_rules_restaurant_id ON public.availability_rules(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_availability_rules_dates ON public.availability_rules(start_date, end_date);