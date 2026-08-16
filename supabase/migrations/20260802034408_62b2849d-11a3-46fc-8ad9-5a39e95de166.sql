
-- 1. Drop broken/unused role-check functions
DROP FUNCTION IF EXISTS public.user_roles(uuid, text);
DROP FUNCTION IF EXISTS public.user_roles();

-- 2. menu_item_ingredients: no public read
DROP POLICY IF EXISTS "menu_item_ingredients_public_select" ON public.menu_item_ingredients;
CREATE POLICY "menu_item_ingredients_staff_select" ON public.menu_item_ingredients
FOR SELECT TO authenticated
USING (
  public.is_admin() OR EXISTS (
    SELECT 1 FROM public.menu_items mi
    WHERE mi.id = menu_item_ingredients.menu_item_id
      AND (
        EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = mi.restaurant_id AND (r.owner_id = auth.uid() OR r.admin_id = auth.uid()))
        OR EXISTS (SELECT 1 FROM public.restaurant_staff rs WHERE rs.restaurant_id = mi.restaurant_id AND rs.user_id = auth.uid())
      )
  )
);
REVOKE SELECT ON public.menu_item_ingredients FROM anon;

-- 3. restaurants: remove unconditional public read
DROP POLICY IF EXISTS "Public can view restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "restaurants_public_read" ON public.restaurants;

-- 4. Replace JWT-claim based policies with role-table / membership checks

-- subscription_features
DROP POLICY IF EXISTS subscription_features_select_owner ON public.subscription_features;
DROP POLICY IF EXISTS subscription_features_insert_owner ON public.subscription_features;
DROP POLICY IF EXISTS subscription_features_update_owner ON public.subscription_features;
DROP POLICY IF EXISTS subscription_features_delete_owner ON public.subscription_features;
CREATE POLICY subscription_features_select_owner ON public.subscription_features FOR SELECT TO authenticated USING (public.is_admin() OR auth.uid() = user_id);
CREATE POLICY subscription_features_insert_owner ON public.subscription_features FOR INSERT TO authenticated WITH CHECK (public.is_admin() OR auth.uid() = user_id);
CREATE POLICY subscription_features_update_owner ON public.subscription_features FOR UPDATE TO authenticated USING (public.is_admin() OR auth.uid() = user_id) WITH CHECK (public.is_admin() OR auth.uid() = user_id);
CREATE POLICY subscription_features_delete_owner ON public.subscription_features FOR DELETE TO authenticated USING (public.is_admin() OR auth.uid() = user_id);

-- restaurant_partners
DROP POLICY IF EXISTS "Restaurant partners insert owner or admin" ON public.restaurant_partners;
CREATE POLICY "Restaurant partners insert owner or admin" ON public.restaurant_partners FOR INSERT TO authenticated WITH CHECK (public.is_admin() OR auth.uid() = user_id);

-- notifications
DROP POLICY IF EXISTS "Notifications insert owner or admin" ON public.notifications;
CREATE POLICY "Notifications insert owner or admin" ON public.notifications FOR INSERT TO authenticated WITH CHECK (public.is_admin() OR auth.uid() = user_id);

-- restaurant_locations
DROP POLICY IF EXISTS delete_admin_only ON public.restaurant_locations;
DROP POLICY IF EXISTS update_manager_or_admin ON public.restaurant_locations;
CREATE POLICY delete_admin_only ON public.restaurant_locations FOR DELETE TO authenticated USING (public.is_admin());
CREATE POLICY update_manager_or_admin ON public.restaurant_locations FOR UPDATE TO authenticated USING (manager_id = auth.uid() OR public.is_admin()) WITH CHECK (manager_id = auth.uid() OR public.is_admin());

-- waitlist_audit
DROP POLICY IF EXISTS waitlist_audit_insert_service_or_actor ON public.waitlist_audit;
DROP POLICY IF EXISTS waitlist_audit_modify_admins_only ON public.waitlist_audit;
DROP POLICY IF EXISTS waitlist_audit_select_owner_staff_admin ON public.waitlist_audit;
CREATE POLICY waitlist_audit_insert_actor ON public.waitlist_audit FOR INSERT TO authenticated WITH CHECK (auth.uid() = changed_by);
CREATE POLICY waitlist_audit_modify_admins_only ON public.waitlist_audit FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY waitlist_audit_select_owner_staff_admin ON public.waitlist_audit FOR SELECT TO authenticated
USING (
  (changed_by IS NOT NULL AND changed_by = auth.uid())
  OR public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.waitlist w
    JOIN public.restaurant_staff rs ON rs.restaurant_id = w.restaurant_id
    WHERE w.id = waitlist_audit.entry_id AND rs.user_id = auth.uid()
  )
);

-- currency_exchange_rates
DROP POLICY IF EXISTS currency_rates_service_insert ON public.currency_exchange_rates;
DROP POLICY IF EXISTS currency_rates_service_update ON public.currency_exchange_rates;
DROP POLICY IF EXISTS currency_rates_service_delete ON public.currency_exchange_rates;
CREATE POLICY currency_rates_admin_insert ON public.currency_exchange_rates FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY currency_rates_admin_update ON public.currency_exchange_rates FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY currency_rates_admin_delete ON public.currency_exchange_rates FOR DELETE TO authenticated USING (public.is_admin());

-- system_settings
DROP POLICY IF EXISTS admins_can_view_settings_read_only ON public.system_settings;
DROP POLICY IF EXISTS admins_manage_settings ON public.system_settings;
CREATE POLICY admins_can_view_settings_read_only ON public.system_settings FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY admins_manage_settings ON public.system_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- regional_* tables: admin-only management, scoped by real role table
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['regional_audit_log','regional_compliance','regional_payment_methods','regional_plan_features','regional_plan_pricing'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS tenant_select ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant_insert ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant_update ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant_delete ON public.%I', t);
    EXECUTE format('CREATE POLICY admin_select ON public.%I FOR SELECT TO authenticated USING (public.is_admin())', t);
    EXECUTE format('CREATE POLICY admin_insert ON public.%I FOR INSERT TO authenticated WITH CHECK (public.is_admin())', t);
    EXECUTE format('CREATE POLICY admin_update ON public.%I FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())', t);
    EXECUTE format('CREATE POLICY admin_delete ON public.%I FOR DELETE TO authenticated USING (public.is_admin())', t);
  END LOOP;
END $$;

-- tenant_* tables: tenant_id maps to a restaurant the user can manage
DO $$
DECLARE t text; pol record;
BEGIN
  FOREACH t IN ARRAY ARRAY['tenant_resource_usage','tenant_resource_quotas','tenant_isolation_settings'] LOOP
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename=t LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, t);
    END LOOP;
    EXECUTE format('CREATE POLICY tenant_member_select ON public.%I FOR SELECT TO authenticated USING (public.is_admin() OR public.can_manage_restaurant(auth.uid(), tenant_id))', t);
    EXECUTE format('CREATE POLICY tenant_member_insert ON public.%I FOR INSERT TO authenticated WITH CHECK (public.is_admin() OR public.can_manage_restaurant(auth.uid(), tenant_id))', t);
    EXECUTE format('CREATE POLICY tenant_member_update ON public.%I FOR UPDATE TO authenticated USING (public.is_admin() OR public.can_manage_restaurant(auth.uid(), tenant_id)) WITH CHECK (public.is_admin() OR public.can_manage_restaurant(auth.uid(), tenant_id))', t);
    EXECUTE format('CREATE POLICY tenant_member_delete ON public.%I FOR DELETE TO authenticated USING (public.is_admin() OR public.can_manage_restaurant(auth.uid(), tenant_id))', t);
  END LOOP;
END $$;

-- capacity_alerts & performance_thresholds: scope by restaurant access
DO $$
DECLARE t text; pol record;
BEGIN
  FOREACH t IN ARRAY ARRAY['capacity_alerts','performance_thresholds'] LOOP
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename=t AND policyname LIKE '%tenant%' LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, t);
    END LOOP;
    EXECUTE format('CREATE POLICY restaurant_scoped_select ON public.%I FOR SELECT TO authenticated USING (public.is_admin() OR public.can_access_restaurant(auth.uid(), restaurant_id))', t);
    EXECUTE format('CREATE POLICY restaurant_scoped_insert ON public.%I FOR INSERT TO authenticated WITH CHECK (public.is_admin() OR public.can_manage_restaurant(auth.uid(), restaurant_id))', t);
    EXECUTE format('CREATE POLICY restaurant_scoped_update ON public.%I FOR UPDATE TO authenticated USING (public.is_admin() OR public.can_manage_restaurant(auth.uid(), restaurant_id)) WITH CHECK (public.is_admin() OR public.can_manage_restaurant(auth.uid(), restaurant_id))', t);
    EXECUTE format('CREATE POLICY restaurant_scoped_delete ON public.%I FOR DELETE TO authenticated USING (public.is_admin() OR public.can_manage_restaurant(auth.uid(), restaurant_id))', t);
  END LOOP;
END $$;

-- 5. Revoke anonymous EXECUTE on privileged SECURITY DEFINER helpers
REVOKE EXECUTE ON FUNCTION public.authorize() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.authorize(text) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_user_highest_role(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.can_view_all_roles() FROM anon;
REVOKE EXECUTE ON FUNCTION public.can_manage_target_role(uuid, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.create_api_key(text, integer, timestamp with time zone) FROM anon;
REVOKE EXECUTE ON FUNCTION public.can_access_restaurant(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.can_manage_restaurant(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.has_role_group(uuid, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.has_role_level(uuid, integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_restaurant_owner(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_restaurant_owner(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_admin_user(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_user_role(uuid) FROM anon;
