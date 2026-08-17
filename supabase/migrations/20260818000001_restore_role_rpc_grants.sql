-- Restore authenticated EXECUTE on role/permission RPCs (2026-08-18)
-- ------------------------------------------------
-- BUG REPORTED: superadmin displays as "customer" after password reset.
-- ROOT CAUSE (live-verified): the three role RPCs plus several RLS-policy
-- helper functions lost their `authenticated` EXECUTE grants in the live DB
-- (recorded intent in 20260701065920 was never re-applied; 20260802034408
-- only revoked anon). Every authenticated role lookup threw 42501:
--
--   ERROR: 42501: permission denied for function get_user_highest_role
--
-- so the frontend fell through to the default 'customer' role. The same
-- breakage affects RLS policies evaluated as authenticated:
--   - user_roles SELECT   (can_view_all_roles())            -> role display
--   - audit_logs          (get_user_role(auth.uid()))       -> admin audit view
--   - permissions         (has_role(...), roles={public})   -> admin permission mgmt
--   - events              (has_role_group(...))             -> events CRUD
--   - capacity_alerts / performance_thresholds / tenant_*  (can_access_restaurant/
--                                                            can_manage_restaurant)
--   - combination_table_members (is_staff())
--   - api key creation    (create_api_key(...))
--
-- FIX: GRANT EXECUTE to authenticated on the RPCs the app + policies need.
-- SECURITY: exec_sql / authorize / get_available_roles / is_admin_user(uuid) /
-- is_restaurant_owner(uuid,uuid) stay service_role-only (no app callers, and
-- exec_sql would be RCE if exposed to authenticated).
-- Idempotent: GRANT is safe to re-run.
-- ------------------------------------------------

GRANT EXECUTE ON FUNCTION public.get_user_highest_role(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role_level(uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role_group(uuid, text) TO authenticated;
-- has_role guards the `permissions` table whose policy roles = {public}, so anon needs it too.
GRANT EXECUTE ON FUNCTION public.has_role(uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_all_roles() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_target_role(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_restaurant(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_restaurant(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_api_key(text, integer, timestamp with time zone) TO authenticated;