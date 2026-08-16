-- Add special_event_id to payments so special event deposits have a first-class
-- payment subject (previously only reservations could own a payment row).
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS special_event_id UUID REFERENCES public.special_events(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_payments_special_event_id
  ON public.payments(special_event_id);

-- A payment is tied to at most one subject: a reservation OR a special event.
-- Untied payments (e.g. subscriptions) remain allowed.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'payments_single_payment_subject'
  ) THEN
    ALTER TABLE public.payments
      ADD CONSTRAINT payments_single_payment_subject
      CHECK (NOT (reservation_id IS NOT NULL AND special_event_id IS NOT NULL));
  END IF;
END $$;