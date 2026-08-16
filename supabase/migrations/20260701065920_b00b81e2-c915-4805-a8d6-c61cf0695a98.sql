
-- =========================================================
-- 1) Revoke EXECUTE on all SECURITY DEFINER functions in public
--    from PUBLIC / anon / authenticated, then whitelist re-grants
-- =========================================================
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT p.oid,
           n.nspname,
           p.proname,
           pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prosecdef = true
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %I.%I(%s) FROM PUBLIC, anon, authenticated',
                   r.nspname, r.proname, r.args);
  END LOOP;
END $$;

-- ---------------------------------------------------------
-- Re-grant EXECUTE to anon on public-facing RPCs
-- ---------------------------------------------------------
DO $$
DECLARE
  fn text;
  r record;
  anon_fns text[] := ARRAY[
    'get_public_restaurant_locations',
    'get_restaurant_location_details',
    'get_restaurant_contact_info',
    'search_restaurants',
    'get_available_tables',
    'get_available_tables_enhanced'
  ];
BEGIN
  FOREACH fn IN ARRAY anon_fns LOOP
    FOR r IN
      SELECT p.oid, pg_get_function_identity_arguments(p.oid) AS args
      FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname='public' AND p.proname=fn AND p.prosecdef=true
    LOOP
      EXECUTE format('GRANT EXECUTE ON FUNCTION public.%I(%s) TO anon, authenticated', fn, r.args);
    END LOOP;
  END LOOP;
END $$;

-- ---------------------------------------------------------
-- Re-grant EXECUTE to authenticated on app RPCs + RLS-support fns
-- ---------------------------------------------------------
DO $$
DECLARE
  fn text;
  r record;
  auth_fns text[] := ARRAY[
    -- Frontend RPCs
    'can_access_restaurant',
    'can_manage_restaurant',
    'has_role_level',
    'has_role_group',
    'get_table_status_realtime',
    'update_table_status',
    'optimize_table_assignments',
    'get_user_highest_role',
    'create_api_key',
    'exec_sql',
    -- Functions referenced by RLS policies
    'is_owner',
    'can_view_all_roles',
    'is_restaurant_owner',
    'get_user_role',
    'has_role',
    'can_manage_target_role',
    'is_staff',
    'is_admin',
    'is_admin_user',
    'authorize'
  ];
BEGIN
  FOREACH fn IN ARRAY auth_fns LOOP
    FOR r IN
      SELECT p.oid, pg_get_function_identity_arguments(p.oid) AS args
      FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname='public' AND p.proname=fn AND p.prosecdef=true
    LOOP
      EXECUTE format('GRANT EXECUTE ON FUNCTION public.%I(%s) TO authenticated', fn, r.args);
      -- RLS-support functions also need anon (in case policies apply to anon on public tables)
      IF fn IN ('is_owner','is_restaurant_owner','get_user_role','has_role','is_admin','is_admin_user','authorize') THEN
        EXECUTE format('GRANT EXECUTE ON FUNCTION public.%I(%s) TO anon', fn, r.args);
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- =========================================================
-- 2) Remove broad SELECT policies on public storage buckets
--    Files remain accessible via public URL; listing is disabled.
-- =========================================================
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Public Avatar Access" ON storage.objects;
