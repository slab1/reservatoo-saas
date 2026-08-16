
-- Allow authenticated customers to insert their own reservations
DROP POLICY IF EXISTS "Customers can create own reservations" ON public.reservations;
CREATE POLICY "Customers can create own reservations"
ON public.reservations
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Allow customers to view their own reservations
DROP POLICY IF EXISTS "Customers can view own reservations" ON public.reservations;
CREATE POLICY "Customers can view own reservations"
ON public.reservations
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Allow customers to update their own reservations (e.g. cancel, modify)
DROP POLICY IF EXISTS "Customers can update own reservations" ON public.reservations;
CREATE POLICY "Customers can update own reservations"
ON public.reservations
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Allow customers to delete (cancel) their own reservations
DROP POLICY IF EXISTS "Customers can delete own reservations" ON public.reservations;
CREATE POLICY "Customers can delete own reservations"
ON public.reservations
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
