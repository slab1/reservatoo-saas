-- Add special-events payment columns missing from the live schema (audit H1).
-- Live special_events has NO payment columns; the client (SpecialEventBooking.tsx)
-- and edge functions (create-payment-intent, stripe-webhook) reference:
--   payment_status, quote_estimate, deposit_amount, guest_count
-- Additive only — safe to run at any time. Idempotent via ADD COLUMN IF NOT EXISTS.
ALTER TABLE public.special_events
  ADD COLUMN IF NOT EXISTS payment_status TEXT,
  ADD COLUMN IF NOT EXISTS quote_estimate NUMERIC,
  ADD COLUMN IF NOT EXISTS deposit_amount NUMERIC,
  ADD COLUMN IF NOT EXISTS guest_count INTEGER;
