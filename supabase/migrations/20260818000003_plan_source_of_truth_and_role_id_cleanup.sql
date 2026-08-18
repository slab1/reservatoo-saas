-- 20260818000003_plan_source_of_truth_and_role_id_cleanup.sql
-- Resolve the plan source-of-truth (partner.subscription_plan_id is authoritative,
-- restaurants.plan_id is a legacy mirror) and clean up the user_roles role_id anomaly.
--
-- Rules established (matching live behavior + closing the stale-mirror hole):
--   1. user_roles.role is authoritative; role_id is a legacy mirror id. Fix the
--      one stale row (role='inventory_manager' vs role_id='system_admin').
--   2. Restaurants with a restaurant_partners row resolve their plan from
--      partner.subscription_plan_id (NULL partner plan => Free). A partner row
--      existing means partner plan owns the resolution — the legacy
--      restaurants.plan_id must NOT win when the partner plan is NULL.
--   3. restaurants.plan_id only applies to restaurants with NO partner row.
--   4. Sync the legacy mirror on partner plan change so data stays consistent.

-- 1. Fix user_roles.role_id legacy anomaly (role is authoritative).
UPDATE public.user_roles
SET role_id = 'inventory_manager', updated_at = now()
WHERE user_id = '35c6e819-0f44-43dc-8ebb-f6aedf29d844'
  AND role = 'inventory_manager'
  AND role_id IS DISTINCT FROM 'inventory_manager';

-- 2. Backfill stale restaurants.plan_id mirrors to match the partner plan.
UPDATE public.restaurants r
SET plan_id = rp.subscription_plan_id, updated_at = now()
FROM public.restaurant_partners rp
WHERE (rp.user_id = r.owner_id OR rp.user_id = r.admin_id)
  AND rp.subscription_plan_id IS NOT NULL
  AND r.plan_id IS DISTINCT FROM rp.subscription_plan_id;

-- 3. get_restaurant_features: plan resolution now treats a partner row as
--    authoritative. NULL partner plan => Free; restaurants.plan_id (legacy)
--    is used only for restaurants without a partner row.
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
      WHEN rp.user_id IS NOT NULL THEN COALESCE(rp.subscription_plan_id, 'a25d3dd7-f4b2-4ddb-9840-51b85ef30d59')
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

-- 4. Keep the legacy mirror consistent on partner plan changes.
CREATE OR REPLACE FUNCTION public.sync_restaurant_plan_from_partner()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.restaurants
  SET plan_id = NEW.subscription_plan_id, updated_at = now()
  WHERE (owner_id = NEW.user_id OR admin_id = NEW.user_id)
    AND plan_id IS DISTINCT FROM NEW.subscription_plan_id;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_restaurant_partners_plan_sync ON public.restaurant_partners;
CREATE TRIGGER trg_restaurant_partners_plan_sync
  AFTER INSERT OR UPDATE OF subscription_plan_id ON public.restaurant_partners
  FOR EACH ROW EXECUTE FUNCTION public.sync_restaurant_plan_from_partner();

-- Trigger-only SD function: no direct caller → revoke PUBLIC/anon/authenticated
-- EXECUTE so the linter's anon-executable-SD check stays clean.
REVOKE ALL ON FUNCTION public.sync_restaurant_plan_from_partner() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sync_restaurant_plan_from_partner() FROM anon, authenticated;