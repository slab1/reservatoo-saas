-- Linter hardening pass (2026-08-17) for Supabase Database Linter findings
-- (computed from pg_proc/pg_policies live state; re-runnable via DO-block idempotency)

-- ── 1) function_search_path_mutable: pin search_path on handle_updated_at ──
ALTER FUNCTION public.handle_updated_at() SET search_path = public;

-- ── 2) rls_policy_always_true: replace contact_messages_insert_any WITH CHECK(true) ──
-- Constrains: user_id cannot be spoofed (must match auth.uid(), NULL for anon),
-- status locked to 'new' (no forged resolution states), restaurant_id must exist (or NULL = platform msg).
DROP POLICY IF EXISTS contact_messages_insert_any ON public.contact_messages;
CREATE POLICY contact_messages_insert_any ON public.contact_messages
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    user_id IS NOT DISTINCT FROM auth.uid()
    AND status = 'new'
    AND (restaurant_id IS NULL
         OR EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = contact_messages.restaurant_id))
  );

-- ── 3) anon/authenticated_security_definer_function_executable ──
-- REVOKE-all group: functions with NO app callers (verified via src grep) and no RLS
-- policy dependency. Default CREATE FUNCTION grants EXECUTE to PUBLIC, so we must
-- revoke from PUBLIC explicitly, then restore only service_role (edge functions/admin ops).
DO $$
DECLARE
    r record;
BEGIN
    -- Functions that lose anon+authenticated entirely (keep service_role only):
    FOR r IN
        SELECT p.oid::regprocedure AS sig, p.proname AS name
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.proname IN (
            'notify_restaurant_contact',   -- trigger-only; triggers need no EXECUTE
            'get_regional_features',       -- orphan scaffold, no src refs
            'get_regional_pricing',        -- orphan scaffold, no src refs
            'get_available_roles',         -- no src refs
            'get_restaurant_settings',     -- no src refs (restaurant_settings is a TABLE, not this fn)
            'find_available_time_slots'    -- legacy; booking flow uses get_available_tables*
          )
    LOOP
        EXECUTE 'REVOKE EXECUTE ON FUNCTION ' || r.sig || ' FROM PUBLIC';
        EXECUTE 'REVOKE EXECUTE ON FUNCTION ' || r.sig || ' FROM anon';
        EXECUTE 'REVOKE EXECUTE ON FUNCTION ' || r.sig || ' FROM authenticated';
        EXECUTE 'GRANT EXECUTE ON FUNCTION ' || r.sig || ' TO service_role';
    END LOOP;

    -- Owner-gated feature RPCs: revoke anon, keep authenticated (owner UI + RLS policies).
    -- (PUBLIC revoke first, then explicit authenticated grant.)
    FOR r IN
        SELECT p.oid::regprocedure AS sig, p.proname AS name
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.proname IN ('get_restaurant_features', 'has_feature', 'is_platform_admin')
    LOOP
        EXECUTE 'REVOKE EXECUTE ON FUNCTION ' || r.sig || ' FROM PUBLIC';
        EXECUTE 'REVOKE EXECUTE ON FUNCTION ' || r.sig || ' FROM anon';
        EXECUTE 'GRANT EXECUTE ON FUNCTION ' || r.sig || ' TO authenticated';
    END LOOP;
END $$;

-- ── KEPT anon-executable SECURITY DEFINER (documented as intentional) ──
-- is_admin() / is_admin_user() / is_owner() / is_restaurant_owner(): called inside
-- RLS policies on tables with roles {public} (e.g. restaurant_staff, contact_messages).
-- Revoking EXECUTE re-breaks marketplace/staff reads with 42501 (see 20260817000008).
-- get_restaurant_location_details(): public RestaurantDetails page; gates email/phone
-- internally (returns NULL unless caller is staff/manager/admin or restaurant admin).