
-- First, let's clean up any existing duplicate data and then add the missing pieces
-- Delete any existing sample data that might conflict
DELETE FROM tables WHERE table_number LIKE 'T%' AND section IN ('Main Dining', 'Window Section', 'Private Area');

-- Insert sample restaurant locations for existing restaurants (avoiding duplicates)
INSERT INTO restaurant_locations (id, restaurant_id, address, city, state, zip, phone, operating_hours)
SELECT 
  gen_random_uuid(),
  r.id,
  '123 Main Street',
  'San Francisco',
  'CA',
  '94102',
  '(555) 123-4567',
  '{"monday": "17:00-23:00", "tuesday": "17:00-23:00", "wednesday": "17:00-23:00", "thursday": "17:00-23:00", "friday": "17:00-24:00", "saturday": "17:00-24:00", "sunday": "17:00-22:00"}'::jsonb
FROM restaurants r
WHERE NOT EXISTS (
  SELECT 1 FROM restaurant_locations rl WHERE rl.restaurant_id = r.id
)
LIMIT 5;

-- Insert sample tables for restaurant locations that don't have tables yet
WITH location_data AS (
  SELECT rl.id as location_id 
  FROM restaurant_locations rl
  WHERE NOT EXISTS (
    SELECT 1 FROM tables t WHERE t.restaurant_location_id = rl.id
  )
  LIMIT 5
)
INSERT INTO tables (restaurant_location_id, table_number, capacity, section, is_available)
SELECT 
  ld.location_id,
  'T' || generate_series,
  CASE 
    WHEN generate_series <= 4 THEN 2
    WHEN generate_series <= 8 THEN 4
    WHEN generate_series <= 10 THEN 6
    ELSE 8
  END,
  CASE 
    WHEN generate_series <= 6 THEN 'Main Dining'
    WHEN generate_series <= 10 THEN 'Window Section'
    ELSE 'Private Area'
  END,
  true
FROM location_data ld, generate_series(1, 12);

-- Create a function to check table availability that considers existing reservations
CREATE OR REPLACE FUNCTION get_available_tables(
  p_location_id uuid,
  p_date date,
  p_time time,
  p_party_size integer
)
RETURNS TABLE (
  id uuid,
  table_number text,
  capacity integer,
  section text,
  restaurant_location_id uuid
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    t.id,
    t.table_number,
    t.capacity,
    t.section,
    t.restaurant_location_id
  FROM tables t
  WHERE t.restaurant_location_id = p_location_id
    AND t.capacity >= p_party_size
    AND t.is_available = true
    AND NOT EXISTS (
      SELECT 1 
      FROM reservations r 
      WHERE r.table_id = t.id 
        AND r.reservation_date = p_date
        AND r.reservation_time = p_time
        AND r.status IN ('confirmed', 'pending')
    );
END;
$$;
