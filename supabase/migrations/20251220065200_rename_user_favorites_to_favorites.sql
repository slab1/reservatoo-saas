-- Rename user_favorites table to favorites to match API expectations
-- This fixes the table name mismatch between database schema and API code

-- Rename the table
ALTER TABLE public.user_favorites RENAME TO favorites;

-- Update any references in RLS policies if they exist
-- (The existing policies should work as they reference the table by its new name)

-- Add comment for documentation
COMMENT ON TABLE public.favorites IS 'User favorite restaurants - renamed from user_favorites to match API expectations';
