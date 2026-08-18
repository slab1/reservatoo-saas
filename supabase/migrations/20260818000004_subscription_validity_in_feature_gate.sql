-- 20260818000004_subscription_validity_in_feature_gate.sql
-- Feature gate must honor subscription validity. A partner is entitled to a
-- paid plan only while the subscription (status='active', end_date future) or
-- trial (status='trial', trial_end_date future) is in force. Expired, lapsed,
-- or cancelled partners resolve to the Free plan — matching the frontend hook
-- usePartnerSubscription, which already computes hasActiveSubscription=false
-- for these rows.
--
-- Resolution order (get_restaurant_features):
--   1. Partner row + subscription in force  -> partner plan (NULL => Free)
--   2. Partner row, subscription lapsed     -> Free
--   3. No partner row                       -> restaurants.plan_id (legacy), else Free
-- Overrides (restaurant_feature_overrides) still win on top (admins force on/off).

CREATE OR REPLACE FUNCTION public.get_restaurant_features(p_restaurant_id uuid)
RETURNS TABLE(feature_key text, enabled boolean, source text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_plan_id uuid;
  v_feature record;
BEGIN
  IF NOT (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = p_restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
  ) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  SELECT CASE
      -- Partner exists and subscription/trial is in force -> their plan.
      WHEN rp.user_id IS NOT NULL AND (
             (rp.subscription_status = 'active'
              AND rp.subscription_end_date IS NOT NULL
              AND rp.subscription_end_date > now())
          OR (rp.subscription_status = 'trial'
              AND rp.trial_end_date IS NOT NULL
              AND rp.trial_end_date > now())
      ) THEN COALESCE(rp.subscription_plan_id, 'a25d3dd7-f4b2-4ddb-9840-51b85ef30d59')
      -- Partner exists but subscription lapsed / cancelled / unpaid -> Free.
      WHEN rp.user_id IS NOT NULL THEN 'a25d3dd7-f4b2-4ddb-9840-51b85ef30d59'
      -- No partner row -> legacy per-restaurant plan (mirror), else Free.
      ELSE COALESCE(r.plan_id, 'a25d3dd7-f4b2-4ddb-9840-51b85ef30d59')
    END
  INTO v_plan_id
  FROM public.restaurants r
  LEFT JOIN public.restaurant_partners rp
    ON rp.user_id = r.owner_id OR rp.user_id = r.admin_id
  WHERE r.id = p_restaurant_id
  LIMIT 1;

  FOR v_feature IN
    SELECT f.name AS feature_key
    FROM public.subscription_features f
    ORDER BY f.name
  LOOP
    feature_key := v_feature.feature_key;
    source := 'plan';
    -- Override wins when present; otherwise fall back to the plan base.
    -- (Scalar subqueries: a bare SELECT..INTO FROM overrides returns no row when
    -- there is no override, leaving `enabled` NULL — the plan base was never
    -- evaluated. Scalar subqueries always yield exactly one value.)
    enabled := COALESCE(
      (SELECT ro.enabled FROM public.restaurant_feature_overrides ro
       WHERE ro.restaurant_id = p_restaurant_id AND ro.feature_key = v_feature.feature_key),
      EXISTS (
        SELECT 1 FROM public.plan_features pf
        WHERE pf.plan_id = v_plan_id AND pf.feature_key = v_feature.feature_key AND pf.is_available
      )
    );
    IF EXISTS (
      SELECT 1 FROM public.restaurant_feature_overrides ro
      WHERE ro.restaurant_id = p_restaurant_id AND ro.feature_key = v_feature.feature_key
    ) THEN
      source := 'override';
    END IF;
    RETURN NEXT;
  END LOOP;
END;
$$;