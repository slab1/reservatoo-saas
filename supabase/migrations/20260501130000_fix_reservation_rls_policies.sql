-- Fix RLS policies on reservations table
-- This migration replaces all existing policies with properly scoped ones

-- First, drop ALL existing policies on reservations
DROP POLICY IF EXISTS "Users can insert their own reservations" ON public.reservations;
DROP POLICY IF EXISTS "Users can update their own reservations" ON public.reservations;
DROP POLICY IF EXISTS "Users can view their own reservations" ON public.reservations;
DROP POLICY IF EXISTS "Staff can update restaurant reservations" ON public.reservations;
DROP POLICY IF EXISTS "Staff can view restaurant reservations" ON public.reservations;
DROP POLICY IF EXISTS "Admins can view all reservations" ON public.reservations;
DROP POLICY IF EXISTS "Bookings visible after 2024-01-01" ON public.reservations;
DROP POLICY IF EXISTS "Restaurant staff can view reservations" ON public.reservations;
DROP POLICY IF EXISTS "Restaurant staff can update reservations" ON public.reservations;
DROP POLICY IF EXISTS "Users can insert own reservations" ON public.reservations;
DROP POLICY IF EXISTS "Users can view own reservations" ON public.reservations;

-- Ensure RLS is enabled
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

-- 1. Authenticated users can insert their own reservations
CREATE POLICY "Users can insert own reservations"
  ON public.reservations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 2. Users can view their own reservations
CREATE POLICY "Users can view own reservations"
  ON public.reservations FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- 3. Users can update/cancel their own reservations
CREATE POLICY "Users can update own reservations"
  ON public.reservations FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

-- 4. Restaurant owners/managers can view and update reservations at their restaurants
CREATE POLICY "Restaurant staff can view reservations"
  ON public.reservations FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = reservations.restaurant_id
      AND r.admin_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.restaurant_id = reservations.restaurant_id
      AND ur.role IN ('restaurant_owner', 'restaurant_manager', 'restaurant_staff')
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role IN ('superadmin', 'system_admin')
    )
  );

-- 5. Restaurant staff can update reservation status
CREATE POLICY "Restaurant staff can update reservations"
  ON public.reservations FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = reservations.restaurant_id
      AND r.admin_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.restaurant_id = reservations.restaurant_id
      AND ur.role IN ('restaurant_owner', 'restaurant_manager', 'restaurant_staff')
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role IN ('superadmin', 'system_admin')
    )
  );

-- 6. Admins can view all reservations
CREATE POLICY "Admins can view all reservations"
  ON public.reservations FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role IN ('superadmin', 'system_admin')
    )
  );
