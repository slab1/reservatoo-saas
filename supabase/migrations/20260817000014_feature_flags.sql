-- 20260817000014_feature_flags.sql
-- Feature-flag layer: subscription_features catalog + plan_features seeding +
-- restaurant_feature_overrides (superadmin force on/off) + has_feature /
-- get_restaurant_features RPCs. Plan base drives availability; override wins.

-- 1. Normalize plan rows so all plans resolve by plan_key.
--    - Free (a25d3dd7...) is THE free plan; no other row uses 'free' → backfill it.
--    - Legacy duplicate set (Basic c4f8384e..., Premium df25cd0e..., Enterprise
--      397929bf...) has plan_key NULL and duplicates the canonical set's keys
--      ('basic'/'professional'/'enterprise' taken by subscription_plans_plan_key_key).
--      No live rows reference them (verified: restaurants/partners/settings/
--      quotas/usage_logs all empty; only 2 vestigial plan_features rows on the
--      legacy Premium, kept as history). Deactivate rather than delete.
UPDATE public.subscription_plans SET plan_key = 'free' WHERE id = 'a25d3dd7-f4b2-4ddb-9840-51b85ef30d59' AND plan_key IS NULL;
UPDATE public.subscription_plans SET is_active = false WHERE id IN (
  'c4f8384e-6ced-422d-b497-40e652048cb1',
  'df25cd0e-3460-4dee-b9cb-5687b63d4cb6',
  '397929bf-3a49-4616-aced-b78597a013f6'
) AND is_active IS DISTINCT FROM false;

-- 2. Feature catalog (idempotent via UNIQUE(name)).
--    Every feature is backed by an existing live table family (verified via
--    pg_class scan 2026-08-17): waitlist → waitlist, staff_management →
--    restaurant_staff/staff_shifts, online_ordering → orders/order_items,
--    floor_plan_manager → floor_plans/table_sections/table_combinations/tables,
--    loyalty_program → loyalty_programs/loyalty_points, etc.
INSERT INTO public.subscription_features (name, description, category) VALUES
  ('reservations',          'Online reservation booking with deposit support', 'core'),
  ('menu_management',       'Digital menus with categories, items and modifiers', 'core'),
  ('multi_location',        'Operate more than one restaurant location', 'core'),
  ('contact_inbox',         'Customer messages with owner inbox', 'core'),
  ('review_replies',        'Owners reply publicly to guest reviews', 'core'),
  ('waitlist',              'Digital waitlist with table-ready notifications', 'operations'),
  ('staff_management',      'Staff roles, schedules and shift types', 'operations'),
  ('special_events',        'Host special events with ticket and deposit flows', 'operations'),
  ('inventory',             'Stock levels and ingredient tracking', 'operations'),
  ('floor_plan_manager',    'Floor plans, table sections and combinations', 'operations'),
  ('payments',              'Payments, deposits and refunds', 'money'),
  ('online_ordering',       'Order-ahead via orders / order_items', 'money'),
  ('invoicing',             'Generate and manage invoices', 'money'),
  ('custom_branding',       'Custom branding and appearance settings', 'growth'),
  ('marketing_tools',       'Campaigns, subscribers and promotions', 'growth'),
  ('loyalty_program',       'Loyalty points, tiers and rewards', 'growth'),
  ('advanced_analytics',    'Usage analytics dashboards', 'intelligence'),
  ('capacity_monitoring',   'Capacity alerts and tolerance settings', 'intelligence'),
  ('performance_monitoring','Performance thresholds and alerting', 'intelligence'),
  ('api_access',            'API access for integrations', 'developer'),
  ('enterprise_tenancy',    'Tenant isolation and resource quotas', 'enterprise'),
  ('regional_expansion',    'Regional compliance, payments and pricing', 'enterprise'),
  ('compliance_vault',      'Compliance documents storage', 'enterprise'),
  ('security_monitoring',   'Security events and error logs visibility', 'enterprise')
ON CONFLICT (name) DO NOTHING;

-- 3. plan_features: unique per (plan_id, feature_key) for idempotent seeding.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'plan_features_plan_id_feature_key_key'
  ) THEN
    ALTER TABLE public.plan_features
      ADD CONSTRAINT plan_features_plan_id_feature_key_key UNIQUE (plan_id, feature_key);
  END IF;
END
$$;

-- Seed plan → feature availability per tier (plan_key is source of truth).
-- free
INSERT INTO public.plan_features (plan_id, feature_id, feature_key, feature_name, feature_description, is_available)
SELECT p.id, f.id, f.name, f.name, f.description, true
FROM public.subscription_plans p
CROSS JOIN public.subscription_features f
WHERE p.plan_key = 'free' AND f.name IN
  ('reservations','menu_management','multi_location','contact_inbox','review_replies')
ON CONFLICT (plan_id, feature_key) DO NOTHING;

-- basic: free + waitlist, staff, special events, payments, inventory, branding
INSERT INTO public.plan_features (plan_id, feature_id, feature_key, feature_name, feature_description, is_available)
SELECT p.id, f.id, f.name, f.name, f.description, true
FROM public.subscription_plans p
CROSS JOIN public.subscription_features f
WHERE p.plan_key = 'basic' AND f.name IN
  ('reservations','menu_management','multi_location','contact_inbox','review_replies',
   'waitlist','staff_management','special_events','payments','inventory','custom_branding')
ON CONFLICT (plan_id, feature_key) DO NOTHING;

-- starter: basic + ordering, marketing, loyalty, analytics, invoicing
INSERT INTO public.plan_features (plan_id, feature_id, feature_key, feature_name, feature_description, is_available)
SELECT p.id, f.id, f.name, f.name, f.description, true
FROM public.subscription_plans p
CROSS JOIN public.subscription_features f
WHERE p.plan_key = 'starter' AND f.name IN
  ('reservations','menu_management','multi_location','contact_inbox','review_replies',
   'waitlist','staff_management','special_events','payments','inventory','custom_branding',
   'online_ordering','marketing_tools','loyalty_program','advanced_analytics','invoicing')
ON CONFLICT (plan_id, feature_key) DO NOTHING;

-- professional: starter + floor plan, capacity, performance, api
INSERT INTO public.plan_features (plan_id, feature_id, feature_key, feature_name, feature_description, is_available)
SELECT p.id, f.id, f.name, f.name, f.description, true
FROM public.subscription_plans p
CROSS JOIN public.subscription_features f
WHERE p.plan_key = 'professional' AND f.name IN
  ('reservations','menu_management','multi_location','contact_inbox','review_replies',
   'waitlist','staff_management','special_events','payments','inventory','custom_branding',
   'online_ordering','marketing_tools','loyalty_program','advanced_analytics','invoicing',
   'floor_plan_manager','capacity_monitoring','performance_monitoring','api_access')
ON CONFLICT (plan_id, feature_key) DO NOTHING;

-- enterprise: everything
INSERT INTO public.plan_features (plan_id, feature_id, feature_key, feature_name, feature_description, is_available)
SELECT p.id, f.id, f.name, f.name, f.description, true
FROM public.subscription_plans p
CROSS JOIN public.subscription_features f
WHERE p.plan_key = 'enterprise'
ON CONFLICT (plan_id, feature_key) DO NOTHING;

-- 4. Platform-admin helper (NOT is_owner(): restaurant_owner must NOT self-gate).
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('system_admin','superadmin')
  );
$$;

-- 5. Per-restaurant feature overrides (superadmin/system_admin force on/off).
CREATE TABLE IF NOT EXISTS public.restaurant_feature_overrides (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  feature_key   text NOT NULL,
  enabled       boolean NOT NULL DEFAULT true,
  enabled_by    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, feature_key)
);

ALTER TABLE public.restaurant_feature_overrides ENABLE ROW LEVEL SECURITY;

CREATE POLICY rfo_admin_modify ON public.restaurant_feature_overrides
  FOR ALL TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

CREATE POLICY rfo_read ON public.restaurant_feature_overrides
  FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_id
        AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
    )
  );

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_rfo_updated_at ON public.restaurant_feature_overrides;
CREATE TRIGGER trg_rfo_updated_at
  BEFORE UPDATE ON public.restaurant_feature_overrides
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 6. get_restaurant_features: plan base + override wins, per restaurant.
--    Plan resolution order: partner.subscription_plan_id (owner or admin) →
--    restaurants.plan_id → Free plan.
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

  SELECT COALESCE(
    rp.subscription_plan_id,
    r.plan_id,
    'a25d3dd7-f4b2-4ddb-9840-51b85ef30d59'  -- Free
  ) INTO v_plan_id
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
    SELECT COALESCE(ro.enabled, EXISTS (
      SELECT 1 FROM public.plan_features pf
      WHERE pf.plan_id = v_plan_id AND pf.feature_key = v_feature.feature_key AND pf.is_available
    )) INTO enabled
    FROM public.restaurant_feature_overrides ro
    WHERE ro.restaurant_id = p_restaurant_id AND ro.feature_key = v_feature.feature_key;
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

-- 7. has_feature: fast boolean wrapper (plan base + override wins).
CREATE OR REPLACE FUNCTION public.has_feature(p_restaurant_id uuid, p_feature_key text)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_enabled boolean;
BEGIN
  SELECT g.enabled INTO v_enabled
  FROM public.get_restaurant_features(p_restaurant_id) g
  WHERE g.feature_key = p_feature_key;
  RETURN COALESCE(v_enabled, false);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_restaurant_features(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_feature(uuid, text) TO authenticated;