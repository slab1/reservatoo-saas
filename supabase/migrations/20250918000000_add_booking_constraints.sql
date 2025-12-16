-- Booking time must be in the future
ALTER TABLE public.reservations
  ADD CONSTRAINT booking_time_in_future CHECK (reservation_date::timestamp + reservation_time::interval > now());

-- Booking duration limits (e.g., max 4 hours)
ALTER TABLE public.reservations
  ADD CONSTRAINT booking_duration_limit CHECK (
    estimated_duration IS NULL OR estimated_duration <= interval '4 hours'
  );

-- Minimum advance booking time (e.g., at least 30 minutes in advance)
ALTER TABLE public.reservations
  ADD CONSTRAINT min_advance_booking_time CHECK (
    reservation_date::timestamp + reservation_time::interval >= now() + interval '30 minutes'
  );

-- Table capacity vs party size validation
ALTER TABLE public.reservations
  ADD CONSTRAINT party_size_vs_table_capacity CHECK (
    party_size <= COALESCE((SELECT max_party_size FROM public.tables WHERE id = table_id), 100)
  );

-- Maximum reservations per customer per day (enforced via trigger)
CREATE OR REPLACE FUNCTION public.check_max_bookings_per_customer()
RETURNS TRIGGER AS $$
BEGIN
  IF (
    SELECT COUNT(*) FROM public.reservations
    WHERE user_id = NEW.user_id
      AND reservation_date = NEW.reservation_date
  ) >= 3 THEN
    RAISE EXCEPTION 'Maximum reservations per customer per day exceeded';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_max_bookings_per_customer ON public.reservations;
CREATE TRIGGER trg_max_bookings_per_customer
  BEFORE INSERT ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.check_max_bookings_per_customer();
