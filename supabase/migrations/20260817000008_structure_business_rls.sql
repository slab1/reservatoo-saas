-- Structure business RLS properly (audit round 2, 2026-08-17).
-- Problem found live: stale legacy policies (created under DIFFERENT names than
-- migration 20260816000006 drops) survived and stack on top of the new set,
-- producing permissive policy UNIONS:
--   * restaurant_locations: 3 SELECT policies with qual = TRUE  (addresses +
--     contact_info of EVERY restaurant readable by anon/any user)
--   * restaurant_settings:   SELECT TRUE policy (all settings of all restaurants)
--   * restaurant_locations / restaurant_settings / reservations: INSERT policies
--     with NO WITH CHECK (any authenticated user inserts rows for any restaurant)
--   * menu_items:            SELECT TRUE policy
-- Fix: drop the stale permissive policies; keep the scoped ones; add the missing
-- marketplace-scoped read policies (anon sees data only for ACTIVE restaurants).
-- Applied to the LIVE database via dashboard SQL editor / Management API;
-- kept in repo for history (project convention: live schema is dashboard-managed).

-- ─────────────────────────────────────────────────────────────────────────────
-- restaurants — drop legacy, keep the 20260816000006 set
-- ─────────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins can manage all restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Anyone can view active restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Insert restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Delete restaurants" ON public.restaurants;

-- ─────────────────────────────────────────────────────────────────────────────
-- restaurant_locations — close the TRUE/None leaks
-- ─────────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Public can view locations" ON public.restaurant_locations;
DROP POLICY IF EXISTS "restaurant_locations_public_read" ON public.restaurant_locations;
DROP POLICY IF EXISTS "select_authenticated" ON public.restaurant_locations;
DROP POLICY IF EXISTS "Admins can insert restaurant_locations" ON public.restaurant_locations;
DROP POLICY IF EXISTS "insert_manager_or_auth" ON public.restaurant_locations;
DROP POLICY IF EXISTS "delete_admin_only" ON public.restaurant_locations;
DROP POLICY IF EXISTS "update_manager_or_admin" ON public.restaurant_locations;
DROP POLICY IF EXISTS "Admins can manage all locations" ON public.restaurant_locations;
DROP POLICY IF EXISTS "Manage restaurant_locations" ON public.restaurant_locations;

-- owner + admin + staff may read ANY of their own locations (incl. inactive);
-- marketplace read for anon stays via "Anyone can view active locations".
CREATE POLICY "restaurant_locations_select_owner_or_admin" ON public.restaurant_locations
  FOR SELECT TO authenticated USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_locations.restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.restaurant_staff rs
      WHERE rs.restaurant_id = restaurant_locations.restaurant_id
        AND rs.user_id = auth.uid()
    )
  );

-- owner writes locations (insert/update/delete)
CREATE POLICY "restaurant_locations_insert_owner" ON public.restaurant_locations
  FOR INSERT TO authenticated WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_locations.restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
  );

CREATE POLICY "restaurant_locations_update_owner_or_admin" ON public.restaurant_locations
  FOR UPDATE TO authenticated USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_locations.restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
  ) WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_locations.restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
  );

CREATE POLICY "restaurant_locations_delete_owner_or_admin" ON public.restaurant_locations
  FOR DELETE TO authenticated USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_locations.restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- restaurant_settings — replace TRUE read + None insert with scoped policies
-- ─────────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Public can view restaurant_settings" ON public.restaurant_settings;
DROP POLICY IF EXISTS "Admins can insert restaurant_settings" ON public.restaurant_settings;
DROP POLICY IF EXISTS "Admins can delete restaurant_settings" ON public.restaurant_settings;
DROP POLICY IF EXISTS "Admins can update restaurant_settings" ON public.restaurant_settings;
DROP POLICY IF EXISTS "Restaurant admins can manage settings" ON public.restaurant_settings;
DROP POLICY IF EXISTS "Restaurant staff can view settings" ON public.restaurant_settings;

-- public: settings of ACTIVE restaurants only (hours, config needed by marketplace)
CREATE POLICY "restaurant_settings_select_public" ON public.restaurant_settings
  FOR SELECT TO anon USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_settings.restaurant_id
        AND r.is_active IS NOT FALSE
    )
  );

CREATE POLICY "restaurant_settings_select_owner_or_admin" ON public.restaurant_settings
  FOR SELECT TO authenticated USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_settings.restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_settings.restaurant_id
        AND r.is_active IS NOT FALSE
    )
    OR EXISTS (
      SELECT 1 FROM public.restaurant_staff rs
      WHERE rs.restaurant_id = restaurant_settings.restaurant_id
        AND rs.user_id = auth.uid()
    )
  );

CREATE POLICY "restaurant_settings_insert_owner" ON public.restaurant_settings
  FOR INSERT TO authenticated WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_settings.restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
  );

CREATE POLICY "restaurant_settings_update_owner_or_admin" ON public.restaurant_settings
  FOR UPDATE TO authenticated USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_settings.restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
  ) WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_settings.restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
  );

CREATE POLICY "restaurant_settings_delete_owner_or_admin" ON public.restaurant_settings
  FOR DELETE TO authenticated USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_settings.restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- menu_items — drop the SELECT-true leak; marketplace read stays is_available
-- ─────────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Public can view menu_items" ON public.menu_items;

-- ─────────────────────────────────────────────────────────────────────────────
-- reservations — replace None-INSERT with checked insert; drop duplicate
-- "Customers can *" policies (identical to "Users can *")
-- ─────────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins can insert reservations" ON public.reservations;
DROP POLICY IF EXISTS "Customers can create own reservations" ON public.reservations;
DROP POLICY IF EXISTS "Customers can delete own reservations" ON public.reservations;
DROP POLICY IF EXISTS "Customers can update own reservations" ON public.reservations;
DROP POLICY IF EXISTS "Customers can view own reservations" ON public.reservations;

CREATE POLICY "reservations_insert_own_or_admin" ON public.reservations
  FOR INSERT TO authenticated WITH CHECK (
    user_id = auth.uid() OR public.is_admin()
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- FIX 2: RLS helper functions were never granted EXECUTE to anon/authenticated.
-- Live symptom: 42501 'permission denied for function is_owner /
-- is_restaurant_owner / is_admin_user' on ANY read passing through policies
-- that reference them → menu_items and restaurant_locations were READ-BROKEN
-- for the marketplace. Grant EXECUTE (the functions are read-only role checks).
-- ─────────────────────────────────────────────────────────────────────────────
GRANT EXECUTE ON FUNCTION public.is_admin_user() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_owner() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_restaurant_owner(uuid) TO anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- restaurant_gallery — add marketplace read (public currently has NO SELECT
-- policy on gallery → images invisible; owner ALL policy stays)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE POLICY "restaurant_gallery_select_public" ON public.restaurant_gallery
  FOR SELECT TO anon USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_gallery.restaurant_id
        AND r.is_active IS NOT FALSE
    )
  );

CREATE POLICY "restaurant_gallery_select_owner_or_admin" ON public.restaurant_gallery
  FOR SELECT TO authenticated USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_gallery.restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_gallery.restaurant_id
        AND r.is_active IS NOT FALSE
    )
  );