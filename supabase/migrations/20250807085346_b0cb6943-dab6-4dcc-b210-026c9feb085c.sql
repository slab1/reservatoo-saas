-- Create sample tables for restaurant locations that don't have any tables
DO $$
DECLARE
    loc_rec RECORD;
    table_num INTEGER;
BEGIN
    FOR loc_rec IN 
        SELECT rl.id as location_id
        FROM restaurant_locations rl
        WHERE NOT EXISTS (
            SELECT 1 FROM tables t WHERE t.restaurant_location_id = rl.id
        )
        AND EXISTS (SELECT 1 FROM restaurants r WHERE r.id = rl.restaurant_id)
    LOOP
        -- Create 8 tables for each location
        FOR table_num IN 1..8 LOOP
            INSERT INTO tables (restaurant_location_id, table_number, capacity, is_available, section)
            VALUES (
                loc_rec.location_id,
                'T' || table_num::text,
                CASE 
                    WHEN table_num <= 4 THEN 2
                    WHEN table_num <= 6 THEN 4
                    ELSE 6
                END,
                true,
                CASE 
                    WHEN table_num <= 4 THEN 'Main Dining'
                    ELSE 'Private Section'
                END
            );
        END LOOP;
    END LOOP;
END $$;