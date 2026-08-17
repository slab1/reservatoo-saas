ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payments_select_own_or_owner_or_admin" ON public.payments;
DROP POLICY IF EXISTS "payments_insert_own" ON public.payments;
DROP POLICY IF EXISTS "payments_update_admin" ON public.payments;
DROP POLICY IF EXISTS "payments_delete_admin" ON public.payments;

CREATE POLICY "payments_select_own_or_owner_or_admin" ON public.payments FOR SELECT TO authenticated USING (
  user_id = auth.uid()
  OR public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.restaurants r
    WHERE r.id = payments.restaurant_id
    AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
  )
);

CREATE POLICY "payments_insert_own" ON public.payments FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid() OR public.is_admin()
);

CREATE POLICY "payments_update_admin" ON public.payments FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "payments_delete_admin" ON public.payments FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "user_roles_select_own_or_admin_or_notify" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_insert_admin_or_self_nonpriv" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_update_admin_or_self_nonpriv" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_delete_admin" ON public.user_roles;

CREATE POLICY "user_roles_select_own_or_admin_or_notify" ON public.user_roles FOR SELECT TO authenticated USING (
  user_id = auth.uid()
  OR public.is_admin()
  OR role IN ('system_admin', 'superadmin', 'restaurant_owner')
);

CREATE POLICY "user_roles_insert_admin_or_self_nonpriv" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (
  public.is_admin()
  OR (user_id = auth.uid() AND role NOT IN ('superadmin', 'system_admin', 'admin'))
);

CREATE POLICY "user_roles_update_admin_or_self_nonpriv" ON public.user_roles FOR UPDATE TO authenticated USING (
  user_id = auth.uid() OR public.is_admin()
) WITH CHECK (
  public.is_admin()
  OR (user_id = auth.uid() AND role NOT IN ('superadmin', 'system_admin', 'admin'))
);

CREATE POLICY "user_roles_delete_admin" ON public.user_roles FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own_or_admin_or_staff" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;

CREATE POLICY "profiles_select_own_or_admin_or_staff" ON public.profiles FOR SELECT TO authenticated USING (
  id = auth.uid()
  OR public.is_admin()
  OR id IN (SELECT user_id FROM public.user_roles WHERE role IN ('system_admin', 'superadmin', 'restaurant_owner'))
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('restaurant_owner', 'restaurant_manager', 'restaurant_staff', 'inventory_manager')
  )
);

CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (
  id = auth.uid() OR public.is_admin()
);

CREATE POLICY "profiles_update_own_or_admin" ON public.profiles FOR UPDATE TO authenticated USING (
  id = auth.uid() OR public.is_admin()
) WITH CHECK (
  id = auth.uid() OR public.is_admin()
);

CREATE POLICY "profiles_delete_admin" ON public.profiles FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "restaurants_admin_manage" ON public.restaurants;
DROP POLICY IF EXISTS "View restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Public can view restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "restaurants_select_public" ON public.restaurants;
DROP POLICY IF EXISTS "restaurants_select_owner_or_admin" ON public.restaurants;
DROP POLICY IF EXISTS "restaurants_insert_owner" ON public.restaurants;
DROP POLICY IF EXISTS "restaurants_update_owner_or_admin" ON public.restaurants;
DROP POLICY IF EXISTS "restaurants_delete_owner_or_admin" ON public.restaurants;

CREATE POLICY "restaurants_select_public" ON public.restaurants FOR SELECT TO anon USING (is_active IS NOT FALSE);

CREATE POLICY "restaurants_select_owner_or_admin" ON public.restaurants FOR SELECT TO authenticated USING (
  is_active IS NOT FALSE
  OR admin_id = auth.uid()
  OR owner_id = auth.uid()
  OR public.is_admin()
);

CREATE POLICY "restaurants_insert_owner" ON public.restaurants FOR INSERT TO authenticated WITH CHECK (
  admin_id = auth.uid() OR owner_id = auth.uid() OR public.is_admin()
);

CREATE POLICY "restaurants_update_owner_or_admin" ON public.restaurants FOR UPDATE TO authenticated USING (
  admin_id = auth.uid() OR owner_id = auth.uid() OR public.is_admin()
) WITH CHECK (
  admin_id = auth.uid() OR owner_id = auth.uid() OR public.is_admin()
);

CREATE POLICY "restaurants_delete_owner_or_admin" ON public.restaurants FOR DELETE TO authenticated USING (
  admin_id = auth.uid() OR owner_id = auth.uid() OR public.is_admin()
);

DROP POLICY IF EXISTS "api_keys_select_own_or_admin" ON public.api_keys;
DROP POLICY IF EXISTS "api_keys_insert_own_or_admin" ON public.api_keys;
DROP POLICY IF EXISTS "api_keys_update_own_or_admin" ON public.api_keys;
DROP POLICY IF EXISTS "api_keys_delete_own_or_admin" ON public.api_keys;

CREATE POLICY "api_keys_select_own_or_admin" ON public.api_keys FOR SELECT TO authenticated USING (
  user_id = auth.uid() OR public.is_admin()
);

CREATE POLICY "api_keys_insert_own_or_admin" ON public.api_keys FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid() OR public.is_admin()
);

CREATE POLICY "api_keys_update_own_or_admin" ON public.api_keys FOR UPDATE TO authenticated USING (
  user_id = auth.uid() OR public.is_admin()
) WITH CHECK (
  user_id = auth.uid() OR public.is_admin()
);

CREATE POLICY "api_keys_delete_own_or_admin" ON public.api_keys FOR DELETE TO authenticated USING (
  user_id = auth.uid() OR public.is_admin()
);
