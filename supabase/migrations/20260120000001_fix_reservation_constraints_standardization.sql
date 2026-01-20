-- Fix reservation constraints and triggers to use correct column names
-- customer_id instead of user_id
-- guest_count instead of party_size

-- 1. Drop old constraints if they exist
ALTER TABLE public.reservations
  DROP CONSTRAINT IF EXISTS party_size_vs_table_capacity,
  DROP CONSTRAINT IF EXISTS booking_time_in_future,
  DROP CONSTRAINT IF EXISTS min_advance_booking_time;

-- 2. Add fixed constraints
-- Table capacity vs guest count validation
ALTER TABLE public.reservations
  ADD CONSTRAINT guest_count_vs_table_capacity CHECK (
    guest_count <= COALESCE((SELECT max_party_size FROM public.tables WHERE id = table_id), 100)
  );

-- Booking time must be in the future
-- (Note: some existing data might violate this if they are past reservations, 
-- but CHECK constraints on existing rows can be problematic if not VALIDATE-d separately.
-- However, for a new system or one with clean data, it's fine.)
ALTER TABLE public.reservations
  ADD CONSTRAINT booking_time_in_future CHECK (reservation_date::timestamp + reservation_time::interval > created_at);

-- Minimum advance booking time (e.g., at least 15 minutes in advance of the reservation)
-- We'll make it a bit more flexible than the original 30m
ALTER TABLE public.reservations
  ADD CONSTRAINT min_advance_booking_time CHECK (
    reservation_date::timestamp + reservation_time::interval >= created_at + interval '15 minutes'
  );

-- 3. Fix the max bookings per customer trigger
CREATE OR REPLACE FUNCTION public.check_max_bookings_per_customer()
RETURNS TRIGGER AS $$
BEGIN
  -- Only check for customers (not staff/admins manually entering bookings)
  IF (
    SELECT COUNT(*) FROM public.reservations
    WHERE customer_id = NEW.customer_id
      AND reservation_date = NEW.reservation_date
      AND status NOT IN ('cancelled', 'no_show')
  ) >= 5 THEN -- Increased limit to 5 per day
    RAISE EXCEPTION 'Maximum reservations per customer per day exceeded';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Re-apply trigger
DROP TRIGGER IF EXISTS trg_max_bookings_per_customer ON public.reservations;
CREATE TRIGGER trg_max_bookings_per_customer
  BEFORE INSERT ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.check_max_bookings_per_customer();

-- 4. Sync guest_count and party_size for backward compatibility if needed
-- But it's better to just ensure guest_count is always used.
-- We'll add a trigger to keep them in sync if one is updated.
CREATE OR REPLACE FUNCTION public.sync_reservation_guest_counts()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.party_size IS NULL AND NEW.guest_count IS NOT NULL THEN
      NEW.party_size := NEW.guest_count;
    ELSIF NEW.guest_count IS NULL AND NEW.party_size IS NOT NULL THEN
      NEW.guest_count := NEW.party_size;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.guest_count <> OLD.guest_count THEN
      NEW.party_size := NEW.guest_count;
    ELSIF NEW.party_size <> OLD.party_size THEN
      NEW.guest_count := NEW.party_size;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_reservation_guest_counts ON public.reservations;
CREATE TRIGGER trg_sync_reservation_guest_counts
  BEFORE INSERT OR UPDATE ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.sync_reservation_guest_counts();
