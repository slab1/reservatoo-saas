-- First fix the audit log trigger to handle UUID properly
CREATE OR REPLACE FUNCTION process_audit_log()
RETURNS TRIGGER AS $$
DECLARE
    old_data jsonb;
    new_data jsonb;
BEGIN
    IF TG_OP = 'DELETE' THEN
        old_data := to_jsonb(OLD);
        new_data := NULL;
    ELSIF TG_OP = 'UPDATE' THEN
        old_data := to_jsonb(OLD);
        new_data := to_jsonb(NEW);
    ELSE
        old_data := NULL;
        new_data := to_jsonb(NEW);
    END IF;

    INSERT INTO public.audit_logs (
        table_name,
        action,
        event_type,
        old_data,
        new_data,
        user_id,
        record_id
    ) VALUES (
        TG_TABLE_NAME::TEXT,
        TG_OP,
        TG_OP,
        old_data,
        new_data,
        auth.uid(),
        COALESCE(NEW.id, OLD.id)::uuid
    );

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Ensure tables table has the section column
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'tables' AND COLUMN_NAME = 'section') THEN
        ALTER TABLE public.tables ADD COLUMN section TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'tables' AND COLUMN_NAME = 'restaurant_id') THEN
        ALTER TABLE public.tables ADD COLUMN restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'tables' AND COLUMN_NAME = 'restaurant_location_id') THEN
        ALTER TABLE public.tables ADD COLUMN restaurant_location_id UUID REFERENCES public.restaurant_locations(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Now add locations for restaurants that don't have any
INSERT INTO restaurant_locations (restaurant_id, address, city, state, is_primary, phone)
SELECT 
  r.id, 
  jsonb_build_object('street', '123 Main Street', 'city', 'New York', 'state', 'NY', 'zip', '10001', 'country', 'USA'),
  'New York',
  'NY',
  true,
  '+1 (555) 000-0000'
FROM restaurants r
LEFT JOIN restaurant_locations rl ON rl.restaurant_id = r.id
WHERE rl.id IS NULL AND r.is_active = true;

-- Update existing tables to link restaurant_location_id based on restaurant_id if missing
UPDATE public.tables t
SET restaurant_location_id = (
    SELECT rl.id
    FROM public.restaurant_locations rl
    WHERE rl.restaurant_id = t.restaurant_id
    LIMIT 1
)
WHERE t.restaurant_location_id IS NULL
AND t.restaurant_id IS NOT NULL;

-- Update existing tables to link restaurant_id based on restaurant_location_id if missing
UPDATE public.tables t
SET restaurant_id = (
    SELECT rl.restaurant_id
    FROM public.restaurant_locations rl
    WHERE rl.id = t.restaurant_location_id
)
WHERE t.restaurant_id IS NULL
AND t.restaurant_location_id IS NOT NULL;

-- Add default tables for restaurants that have locations but no tables
INSERT INTO tables (restaurant_id, restaurant_location_id, table_number, capacity, section, is_available)
SELECT 
  rl.restaurant_id,
  rl.id,
  'T' || gs.n,
  CASE gs.n % 4 
    WHEN 0 THEN 2 
    WHEN 1 THEN 4 
    WHEN 2 THEN 6
    ELSE 8
  END,
  CASE gs.n % 4 
    WHEN 0 THEN 'Window' 
    WHEN 1 THEN 'Main Dining' 
    WHEN 2 THEN 'Patio'
    ELSE 'Private'
  END,
  true
FROM restaurant_locations rl
CROSS JOIN (SELECT generate_series(1, 10) AS n) gs
WHERE NOT EXISTS (
  SELECT 1 FROM tables t WHERE t.restaurant_location_id = rl.id
);