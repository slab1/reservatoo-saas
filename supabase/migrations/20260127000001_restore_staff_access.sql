
-- Restore staff access to reservations and improve is_admin function
-- This ensures staff (including servers and inventory managers) can see reservations for their restaurant

-- 1. Update is_admin to include more roles if needed, or keep it for high-level admins
-- The current is_admin is already quite broad, but let's make sure it's correct
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('superadmin', 'system_admin', 'admin', 'restaurant_owner', 'restaurant_manager')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 2. Add explicit staff policy for reservations
-- This allows any staff member to view and update reservations for their restaurant
DROP POLICY IF EXISTS "Staff can view restaurant reservations" ON public.reservations;
CREATE POLICY "Staff can view restaurant reservations" ON public.reservations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.restaurant_staff s
            WHERE s.user_id = auth.uid() 
            AND s.restaurant_id = reservations.restaurant_id
        )
    );

DROP POLICY IF EXISTS "Staff can update restaurant reservations" ON public.reservations;
CREATE POLICY "Staff can update restaurant reservations" ON public.reservations
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.restaurant_staff s
            WHERE s.user_id = auth.uid() 
            AND s.restaurant_id = reservations.restaurant_id
        )
    );

-- 3. Ensure staff can also view the profiles of customers who have reservations at their restaurant
-- This is needed for joins like profiles!fk_reservations_customer_profile
DROP POLICY IF EXISTS "Staff can view customer profiles" ON public.profiles;
CREATE POLICY "Staff can view customer profiles" ON public.profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.restaurant_staff s
            JOIN public.reservations r ON r.restaurant_id = s.restaurant_id
            WHERE s.user_id = auth.uid() 
            AND r.customer_id = public.profiles.id
        )
        OR auth.uid() = id -- Can always view own profile
        OR public.is_admin() -- Admins can view all profiles
    );

-- Note: We already have "Public profiles are viewable by everyone" but explicit is better for security if that changes
