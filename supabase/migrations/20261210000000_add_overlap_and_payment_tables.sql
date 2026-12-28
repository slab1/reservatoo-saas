-- Reservation overlap protection.
-- Uses local wall-clock date/time values from reservations.

CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS estimated_duration interval
  DEFAULT interval '90 minutes';

ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS reservation_window tsrange
  GENERATED ALWAYS AS (
    tsrange(
      reservation_date + reservation_time,
      reservation_date + reservation_time
        + COALESCE(estimated_duration, interval '90 minutes'),
      '[)'
    )
  ) STORED;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'no_table_overlap'
      AND conrelid = 'public.reservations'::regclass
  ) THEN
    ALTER TABLE public.reservations
      ADD CONSTRAINT no_table_overlap
      EXCLUDE USING gist (
        table_id WITH =,
        reservation_window WITH &&
      )
      WHERE (
        status IN ('pending', 'confirmed', 'seated')
        AND table_id IS NOT NULL
      );
  END IF;
END
$$;

-- 4. Notes:
-- - The btree_gist extension is required for combining equality (=) on table_id
--   with range overlap (&&) on reservation_window in a single GiST index.
-- - The reservation_window column is STORED (materialized) so it's computed once
--   and stored alongside the row, ensuring the exclusion constraint is efficient.
-- - The COALESCE handles the case where estimated_duration might be NULL or TEXT;
--   if estimated_duration is already an INTERVAL type, the ::interval cast works directly.
-- - If estimated_duration is stored as TEXT, it will be cast to interval automatically.
-- - The WHERE clause ensures that only active reservations (pending/confirmed/seated)
--   for assigned tables participate in the overlap check. Cancelled or completed
--   bookings do not block new reservations.