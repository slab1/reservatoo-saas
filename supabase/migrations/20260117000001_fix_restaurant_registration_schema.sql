
-- Migration to fix inconsistencies in restaurant registration schema
-- Ensures all columns required by the registration flow exist in the restaurants table

-- Add missing columns to restaurants table if they don't exist
DO $$ 
BEGIN
    -- seating_capacity
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'restaurants' AND COLUMN_NAME = 'seating_capacity') THEN
        ALTER TABLE public.restaurants ADD COLUMN seating_capacity INTEGER DEFAULT 0;
    END IF;

    -- cuisine_type (if only cuisine exists)
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'restaurants' AND COLUMN_NAME = 'cuisine_type') THEN
        ALTER TABLE public.restaurants ADD COLUMN cuisine_type TEXT;
    END IF;

    -- description
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'restaurants' AND COLUMN_NAME = 'description') THEN
        ALTER TABLE public.restaurants ADD COLUMN description TEXT;
    END IF;

    -- phone
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'restaurants' AND COLUMN_NAME = 'phone') THEN
        ALTER TABLE public.restaurants ADD COLUMN phone TEXT;
    END IF;

    -- is_active
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'restaurants' AND COLUMN_NAME = 'is_active') THEN
        ALTER TABLE public.restaurants ADD COLUMN is_active BOOLEAN DEFAULT true;
    END IF;
END $$;

-- Ensure restaurant_locations table has all necessary columns
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'restaurant_locations' AND COLUMN_NAME = 'zip_code') THEN
        ALTER TABLE public.restaurant_locations ADD COLUMN zip_code TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'restaurant_locations' AND COLUMN_NAME = 'is_primary') THEN
        ALTER TABLE public.restaurant_locations ADD COLUMN is_primary BOOLEAN DEFAULT false;
    END IF;
END $$;

-- Update indexes for performance on registration-related queries
CREATE INDEX IF NOT EXISTS idx_restaurants_admin_id ON public.restaurants(admin_id);
CREATE INDEX IF NOT EXISTS idx_restaurant_locations_restaurant_id ON public.restaurant_locations(restaurant_id);

-- Add comment for documentation
COMMENT ON COLUMN public.restaurants.seating_capacity IS 'The total seating capacity of the restaurant, used for initial setup and validation.';
