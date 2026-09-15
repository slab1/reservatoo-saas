-- Migration: P0 reservation DB safety (oracle verdict)
-- Date: 2026-02-11
-- Scope: NEW migration only. Idempotent (IF NOT EXISTS / DO $$ guards).
--   1. Overlap guard: BEFORE INSERT OR UPDATE trigger rejecting overlapping
--      confirmed/pending reservations for same restaurant_id+table_id+date+time
--      unless NEW.status = 'cancelled'. Raises SQLSTATE 23P01 ("slot just taken").
--   2. Force-pending: BEFORE INSERT trigger forces NEW.status='pending', then
--      re-applies the settings-gated auto-confirm logic (restaurants.
--      auto_confirm_bookings + booking_settings->>'auto_confirm_limit').
--      The existing trg_auto_confirm_booking trigger is PRESERVED (dropped +
--      recreated with the same name only to guarantee a single instance);
--      its function body is merged idempotently to the settings-gated version
--      so the two triggers chain safely (force-pending sorts first via 00_ prefix).
--   3. RLS hardening: comments + ENABLE RLS guard only. No policy rewrites here.
-- Do NOT apply blindly: needs `supabase db push` + concurrent booking test.

-- ---------------------------------------------------------------------------
-- 1. Overlap guard (no gist/extension assumption: plain EXISTS check)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reject_overlapping_reservation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Cancelled rows never block a slot, and rows moving to cancelled never conflict.
  IF NEW.status = 'cancelled' THEN
    RETURN NEW;
  END IF;

  -- Only table-bound reservations participate (combination-only rows skip).
  IF NEW.table_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.reservations r
    WHERE r.id IS DISTINCT FROM NEW.id
      AND r.restaurant_id IS NOT DISTINCT FROM NEW.restaurant_id
      AND r.table_id IS NOT DISTINCT FROM NEW.table_id
      AND r.reservation_date IS NOT DISTINCT FROM NEW.reservation_date
      AND r.reservation_time IS NOT DISTINCT FROM NEW.reservation_time
      AND r.status IN ('pending', 'confirmed')
  ) THEN
    RAISE EXCEPTION 'reservation slot already taken for this table/date/time'
      USING ERRCODE = '23P01';
  END IF;

  RETURN NEW;
END;
$$;

-- DO $$ guard: CREATE TRIGGER has no IF NOT EXISTS, so the drop+create pair
-- runs only when the table exists (re-runnable on partial / fresh DBs).
DO $$
BEGIN
  IF to_regclass('public.reservations') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS trg_reject_overlapping_reservation ON public.reservations;
    CREATE TRIGGER trg_reject_overlapping_reservation
      BEFORE INSERT OR UPDATE ON public.reservations
      FOR EACH ROW
      EXECUTE FUNCTION public.reject_overlapping_reservation();
  END IF;
END
$$;

-- ---------------------------------------------------------------------------
-- 2a. Force-pending on INSERT (fires BEFORE auto-confirm via 00_ name prefix;
--     Postgres fires BEFORE triggers for the same event in trigger-name order)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.force_pending_reservation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Clients must not set status directly; the DB decides (pending, then
  -- settings-gated auto-confirm below / in trg_auto_confirm_booking).
  NEW.status := 'pending';
  RETURN NEW;
END;
$$;

-- DO $$ guard (same rationale as §1).
DO $$
BEGIN
  IF to_regclass('public.reservations') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS trg_00_force_pending_reservation ON public.reservations;
    CREATE TRIGGER trg_00_force_pending_reservation
      BEFORE INSERT ON public.reservations
      FOR EACH ROW
      EXECUTE FUNCTION public.force_pending_reservation();
  END IF;
END
$$;

-- ---------------------------------------------------------------------------
-- 2b. Merge existing auto-confirm logic idempotently (settings-gated).
--     Trigger NAME is preserved; only the function body is replaced with the
--     canonical gated version so force-pending + auto-confirm chain safely.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.auto_confirm_booking()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  restaurant_auto_confirm BOOLEAN;
  auto_confirm_limit INTEGER;
BEGIN
  -- Only promote rows that are still pending after force-pending.
  IF NEW.status IS DISTINCT FROM 'pending' THEN
    RETURN NEW;
  END IF;

  BEGIN
    SELECT
      r.auto_confirm_bookings,
      (r.booking_settings->>'auto_confirm_limit')::INTEGER
      INTO restaurant_auto_confirm, auto_confirm_limit
    FROM public.restaurants r
    WHERE r.id = NEW.restaurant_id;
  EXCEPTION WHEN OTHERS THEN
    -- Missing restaurant row / malformed settings: stay pending, never fail insert.
    RETURN NEW;
  END;

  IF COALESCE(restaurant_auto_confirm, false)
     AND (auto_confirm_limit IS NULL
          OR COALESCE(NEW.guest_count, NEW.party_size, 0) <= auto_confirm_limit) THEN
    NEW.status := 'confirmed';
  END IF;

  RETURN NEW;
END;
$$;

-- Guarantee exactly one instance of the pre-existing trigger (same name, kept),
-- behind a DO $$ existence guard so the file is re-runnable anywhere.
DO $$
BEGIN
  IF to_regclass('public.reservations') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS trg_auto_confirm_booking ON public.reservations;
    CREATE TRIGGER trg_auto_confirm_booking
      BEFORE INSERT ON public.reservations
      FOR EACH ROW
      EXECUTE FUNCTION public.auto_confirm_booking();
  END IF;
END
$$;

-- ---------------------------------------------------------------------------
-- 3. RLS hardening: comments + enable-guard only (no policy rewrites here).
-- ---------------------------------------------------------------------------
-- NOTE (oracle verdict): existing reservations/special_events policies are left
-- untouched by this migration. Policy changes require pg_policy inspection on
-- the live DB first; an overly restrictive USING here could lock out
-- legitimate bookers. The follow-up (post-push) hardening checklist:
--   a) SELECT * FROM pg_policies WHERE tablename IN ('reservations','special_events');
--   b) confirm anon/authenticated INSERT is scoped to own user_id;
--   c) only then add a restrictive USING (auth.uid() = user_id) behind DO $$.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_class WHERE relname = 'reservations' AND relkind = 'r')
     AND NOT (SELECT relrowsecurity FROM pg_class WHERE relname = 'reservations' AND relkind = 'r') THEN
    ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_class WHERE relname = 'special_events' AND relkind = 'r')
     AND NOT (SELECT relrowsecurity FROM pg_class WHERE relname = 'special_events' AND relkind = 'r') THEN
    ALTER TABLE public.special_events ENABLE ROW LEVEL SECURITY;
  END IF;
END;
$$;
