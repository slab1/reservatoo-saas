-- Fix settings-table constraints for upsert onConflict restaurant_id.
--
-- Ground truth (20260101000000_initial_schema.sql):
-- - public.restaurant_settings (lines 4278-4291) is WIDE with
--   restaurant_id UUID NOT NULL UNIQUE — upsert onConflict restaurant_id works.
--   It has NO auto_confirm_bookings (lives on restaurants ~line 4402) and
--   (pre-migration) NO deposit_type.
-- - public.restaurant_waitlist_settings (12421-12428) and
--   public.restaurant_appearance_settings (12686-12692) have
--   restaurant_id UUID NOT NULL but NO UNIQUE constraint, so the generic
--   useRestaurantSettingsForm upsert fails on those tables.
-- All statements are idempotent (IF NOT EXISTS / pg_constraint guards).

-- 1. restaurant_waitlist_settings: add UNIQUE(restaurant_id) if missing.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'unique_restaurant_waitlist_restaurant_id'
      AND conrelid = 'public.restaurant_waitlist_settings'::regclass
  ) THEN
    ALTER TABLE public.restaurant_waitlist_settings
      ADD CONSTRAINT unique_restaurant_waitlist_restaurant_id UNIQUE (restaurant_id);
  END IF;
END $$;

-- 2. restaurant_appearance_settings: add UNIQUE(restaurant_id) if missing.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'unique_restaurant_appearance_restaurant_id'
      AND conrelid = 'public.restaurant_appearance_settings'::regclass
  ) THEN
    ALTER TABLE public.restaurant_appearance_settings
      ADD CONSTRAINT unique_restaurant_appearance_restaurant_id UNIQUE (restaurant_id);
  END IF;
END $$;

-- 3. restaurant_settings: ensure deposit_type column exists (UI writes flat/percentage).
ALTER TABLE public.restaurant_settings
  ADD COLUMN IF NOT EXISTS deposit_type TEXT DEFAULT 'flat';

-- 4. restaurant_settings: auto_confirm_limit already exists in baseline (no-op guard).
ALTER TABLE public.restaurant_settings
  ADD COLUMN IF NOT EXISTS auto_confirm_limit INTEGER;

-- 5. restaurant_settings: ensure UNIQUE(restaurant_id) exists (already in baseline,
-- but guard for DBs created before the constraint or via partial applies).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.restaurant_settings'::regclass
      AND contype = 'u'
      AND conkey = ARRAY[
        (SELECT attnum FROM pg_attribute
          WHERE attrelid = 'public.restaurant_settings'::regclass
            AND attname = 'restaurant_id')
      ]
  ) THEN
    ALTER TABLE public.restaurant_settings
      ADD CONSTRAINT restaurant_settings_restaurant_id_key UNIQUE (restaurant_id);
  END IF;
END $$;
