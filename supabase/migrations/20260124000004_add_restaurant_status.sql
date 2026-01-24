
-- Migration to add status column to restaurants table
-- Used for approval workflow (pending, approved, rejected)

DO $$ 
BEGIN
    -- status column
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'restaurants' AND COLUMN_NAME = 'status') THEN
        ALTER TABLE public.restaurants ADD COLUMN status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected'));
    END IF;

    -- Update existing records to 'approved' if they were already active
    UPDATE public.restaurants SET status = 'approved' WHERE status IS NULL AND is_active = true;
    UPDATE public.restaurants SET status = 'pending' WHERE status IS NULL AND (is_active = false OR is_active IS NULL);

    -- Ensure is_active reflects the status for existing records
    UPDATE public.restaurants SET is_active = (status = 'approved');

END $$;

-- Add comment for documentation
COMMENT ON COLUMN public.restaurants.status IS 'Approval status of the restaurant: pending, approved, or rejected.';
