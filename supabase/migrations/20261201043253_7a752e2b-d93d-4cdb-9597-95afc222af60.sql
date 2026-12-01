BEGIN;

DROP POLICY IF EXISTS "Public can view restaurant appearance settings" ON public.restaurant_appearance_settings;
CREATE POLICY "Public can view restaurant appearance settings"
ON public.restaurant_appearance_settings
FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.restaurants r
    WHERE r.id = restaurant_appearance_settings.restaurant_id
      AND r.is_active IS NOT FALSE
  )
);

ALTER POLICY "Allow authenticated select"
ON public.table_sections
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.restaurant_locations rl
    WHERE rl.id = table_sections.restaurant_location_id
      AND (
        public.can_access_restaurant((SELECT auth.uid()), rl.restaurant_id)
        OR EXISTS (
          SELECT 1
          FROM public.restaurant_staff rs
          WHERE rs.restaurant_id = rl.restaurant_id
            AND rs.user_id = (SELECT auth.uid())
        )
        OR EXISTS (
          SELECT 1
          FROM public.restaurants r
          WHERE r.id = rl.restaurant_id
            AND (r.owner_id = (SELECT auth.uid()) OR r.admin_id = (SELECT auth.uid()))
        )
        OR public.is_admin()
      )
  )
);

DROP POLICY IF EXISTS "Anyone can view likes" ON public.review_likes;

DROP POLICY IF EXISTS "review_replies_select" ON public.review_replies;
CREATE POLICY "review_replies_select"
ON public.review_replies
FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.restaurants r
    WHERE r.id = review_replies.restaurant_id
      AND r.is_active IS NOT FALSE
  )
  OR (
    (SELECT auth.uid()) IS NOT NULL
    AND (
      public.can_access_restaurant((SELECT auth.uid()), review_replies.restaurant_id)
      OR public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.restaurant_staff rs
        WHERE rs.restaurant_id = review_replies.restaurant_id
          AND rs.user_id = (SELECT auth.uid())
      )
      OR EXISTS (
        SELECT 1
        FROM public.restaurants r
        WHERE r.id = review_replies.restaurant_id
          AND (r.owner_id = (SELECT auth.uid()) OR r.admin_id = (SELECT auth.uid()))
      )
    )
  )
);

DROP POLICY IF EXISTS "Anyone can view tables" ON public.tables;
DROP POLICY IF EXISTS "Public can view tables" ON public.tables;

COMMIT;