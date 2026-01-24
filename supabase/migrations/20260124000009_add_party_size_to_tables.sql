-- Add missing columns to tables table
-- These columns are referenced by several reservation validation functions

DO $$
BEGIN
    -- Add min_party_size if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tables' AND column_name='min_party_size') THEN
        ALTER TABLE public.tables ADD COLUMN min_party_size INTEGER DEFAULT 1;
    END IF;

    -- Add max_party_size if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tables' AND column_name='max_party_size') THEN
        ALTER TABLE public.tables ADD COLUMN max_party_size INTEGER;
        
        -- Initialize max_party_size from capacity
        UPDATE public.tables 
        SET max_party_size = capacity 
        WHERE max_party_size IS NULL;
    END IF;
END $$;

-- Update any remaining NULLs
UPDATE public.tables SET min_party_size = 1 WHERE min_party_size IS NULL;
UPDATE public.tables SET max_party_size = capacity WHERE max_party_size IS NULL;

-- Add a comment
COMMENT ON COLUMN public.tables.min_party_size IS 'Minimum party size allowed for this table';
COMMENT ON COLUMN public.tables.max_party_size IS 'Maximum party size allowed for this table (usually same as capacity)';
