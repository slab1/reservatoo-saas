-- Global destructive migration to remove ALL duplicate foreign key constraints
-- This script identifies constraints that share the same (table, column, foreign_table) 
-- and keeps only one, dropping all others.

DO $$ 
DECLARE 
    r RECORD;
    dropped_count INTEGER := 0;
BEGIN 
    -- Iterate through all duplicate foreign keys
    FOR r IN (
        WITH fk_list AS (
            SELECT 
                tc.table_name, 
                kcu.column_name, 
                tc.constraint_name, 
                ccu.table_name AS foreign_table_name,
                ROW_NUMBER() OVER (
                    PARTITION BY tc.table_name, kcu.column_name, ccu.table_name 
                    ORDER BY tc.constraint_name -- Keep the first one alphabetically
                ) as rnk
            FROM 
                information_schema.table_constraints AS tc 
                JOIN information_schema.key_column_usage AS kcu
                  ON tc.constraint_name = kcu.constraint_name
                  AND tc.table_schema = kcu.table_schema
                JOIN information_schema.constraint_column_usage AS ccu
                  ON ccu.constraint_name = tc.constraint_name
                  AND ccu.table_schema = tc.table_schema
            WHERE tc.constraint_type = 'FOREIGN KEY' 
              AND tc.table_schema = 'public'
        )
        SELECT table_name, constraint_name
        FROM fk_list
        WHERE rnk > 1
    ) LOOP
        EXECUTE 'ALTER TABLE public.' || quote_ident(r.table_name) || ' DROP CONSTRAINT ' || quote_ident(r.constraint_name);
        dropped_count := dropped_count + 1;
    END LOOP;
    
    RAISE NOTICE 'Dropped % duplicate foreign key constraints.', dropped_count;
END $$;
