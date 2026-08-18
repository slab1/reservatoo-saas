-- 20260818000005_reviews_public_select_and_owner_scope.sql
-- Live bug (verified 2026-08-18): `reviews` had RLS enabled but NO SELECT
-- policy for anon/authenticated — only the is_admin() ALL policy could read.
-- Live-verified effects:
--   - Public restaurant page (RestaurantReviews on RestaurantDetails) showed
--     zero reviews to anonymous visitors (anon count = 0)
--   - Plain restaurant_owner in ReviewManagementTab (non-admin) saw zero
--     reviews (count = 0) — review management was broken for real owners
--   - Authenticated customers also read zero reviews
-- Only superadmin/system_admin could read (via is_admin ALL policy).
--
-- Also: the owner-reply UPDATE policy matched restaurant.owner_id ONLY, but the
-- rest of the app scopes by admin_id OR owner_id (InboxTab `.or()`, restaurants
-- RLS, review_replies policies). Owners/admins must manage their restaurant's
-- reviews.

-- 1. Public SELECT for reviews — mirrors review_replies_select (anon+auth,
--    unrestrained), consistent with restaurants_select_public (anon reads
--    active restaurants' public pages).
DROP POLICY IF EXISTS "Public can view reviews" ON public.reviews;
CREATE POLICY "Public can view reviews" ON public.reviews
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- 2. Owners/managers (admin_id OR owner_id) can update replies/status on their
--    restaurant's reviews. Replaces the owner_id-only policy.
DROP POLICY IF EXISTS "Restaurant owners can respond to reviews" ON public.reviews;
CREATE POLICY "Restaurant owners can respond to reviews" ON public.reviews
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = reviews.restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
  );

-- 3. Grant-check: authenticated sessions need UPDATE on reviews to use the
--    policy (public role already covers anon; keep authenticated explicit).
GRANT SELECT, UPDATE ON TABLE public.reviews TO authenticated;
GRANT SELECT ON TABLE public.reviews TO anon;