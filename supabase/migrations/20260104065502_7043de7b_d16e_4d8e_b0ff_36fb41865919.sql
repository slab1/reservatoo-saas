-- Fix RLS issue on currency_exchange_rates table
CREATE POLICY "currency_rates_authenticated_read"
ON public.currency_exchange_rates
FOR SELECT
USING (auth.role() = 'authenticated');