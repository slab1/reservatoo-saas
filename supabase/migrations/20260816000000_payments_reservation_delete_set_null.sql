-- Change payments.reservation_id FK from ON DELETE CASCADE to ON DELETE SET NULL.
-- Deleting a reservation must NOT silently delete the payment row: the Stripe
-- charge already happened, and revenue reporting depends on the payment record
-- surviving. The reservation DELETE policy stays; only the cascade changes.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'payments_reservation_id_fkey'
  ) THEN
    ALTER TABLE public.payments
      DROP CONSTRAINT payments_reservation_id_fkey;
  END IF;
END $$;

ALTER TABLE public.payments
  ADD CONSTRAINT payments_reservation_id_fkey
  FOREIGN KEY (reservation_id) REFERENCES public.reservations(id)
  ON DELETE SET NULL;