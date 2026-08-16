-- Add idempotency table for Stripe webhook processing
-- This prevents duplicate processing of the same Stripe event

CREATE TABLE IF NOT EXISTS public.stripe_processed_events (
  event_id TEXT PRIMARY KEY,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  event_type TEXT NOT NULL,
  reservation_id UUID REFERENCES public.reservations(id) ON DELETE CASCADE,
  metadata JSONB
);

-- Grant appropriate permissions
GRANT SELECT, INSERT ON public.stripe_processed_events TO authenticated;
GRANT SELECT, INSERT ON public.stripe_processed_events TO service_role;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_stripe_processed_events_event_id ON public.stripe_processed_events(event_id);
CREATE INDEX IF NOT EXISTS idx_stripe_processed_events_reservation_id ON public.stripe_processed_events(reservation_id);
CREATE INDEX IF NOT EXISTS idx_stripe_processed_events_processed_at ON public.stripe_processed_events(processed_at);

-- RLS Policies
CREATE POLICY "stripe_processed_events_select_service" ON public.stripe_processed_events
  FOR SELECT TO service_role
  USING (true);

CREATE POLICY "stripe_processed_events_insert_service" ON public.stripe_processed_events
  FOR INSERT TO service_role
  WITH CHECK (true);

-- Allow authenticated users to check if an event was processed (for debugging)
CREATE POLICY "stripe_processed_events_select_auth" ON public.stripe_processed_events
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.reservations r
      WHERE r.id = stripe_processed_events.reservation_id
      AND r.user_id = auth.uid()
    )
  );

COMMENT ON TABLE public.stripe_processed_events IS 'Tracks processed Stripe webhook events to prevent duplicate processing (idempotency)';
COMMENT ON COLUMN public.stripe_processed_events.event_id IS 'Stripe event ID (e.g., evt_1234567890)';
COMMENT ON COLUMN public.stripe_processed_events.event_type IS 'Stripe event type (e.g., payment_intent.succeeded)';
COMMENT ON COLUMN public.stripe_processed_events.reservation_id IS 'Associated reservation ID if applicable';
