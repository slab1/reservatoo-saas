DROP POLICY IF EXISTS "Regional payment methods are readable by authenticated users" ON public.regional_payment_methods;
DROP POLICY IF EXISTS "Authenticated read regional plan features" ON public.regional_plan_features;
DROP POLICY IF EXISTS "Regional compliance is readable by authenticated users" ON public.regional_compliance;
DROP POLICY IF EXISTS "Countries are readable by all authenticated users" ON public.countries;
DROP POLICY IF EXISTS "currency_rates_authenticated_read" ON public.currency_exchange_rates;
DROP POLICY IF EXISTS "Authenticated read regional plan pricing" ON public.regional_plan_pricing;

CREATE POLICY "currency_rates_admin_select"
ON public.currency_exchange_rates
FOR SELECT
TO authenticated
USING (public.is_admin());