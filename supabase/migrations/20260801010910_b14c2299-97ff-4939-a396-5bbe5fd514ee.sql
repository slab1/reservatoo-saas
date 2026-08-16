-- 1. Remove arbitrary SQL execution vector (SECURITY DEFINER, callable by any signed-in user)
DROP FUNCTION IF EXISTS public.exec_sql(text);
DROP FUNCTION IF EXISTS public.secure_exec_sql(text);

-- 2. Internal maintenance helper must never be callable from the API
REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM anon, authenticated, PUBLIC;

-- 3. Revoke anonymous EXECUTE on privileged helpers that public pages never need.
--    (has_role, is_admin, is_owner, is_restaurant_owner are intentionally kept for anon
--     because RLS policies evaluated for anonymous visitors call them.)
REVOKE ALL ON FUNCTION public.authorize() FROM anon, PUBLIC;
REVOKE ALL ON FUNCTION public.authorize(text) FROM anon, PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin_user() FROM anon, PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin_user(uuid) FROM anon, PUBLIC;
REVOKE ALL ON FUNCTION public.get_user_role() FROM anon, PUBLIC;
REVOKE ALL ON FUNCTION public.get_user_role(uuid) FROM anon, PUBLIC;

-- 4. Re-assert grants required by the app for signed-in users
GRANT EXECUTE ON FUNCTION public.authorize() TO authenticated;
GRANT EXECUTE ON FUNCTION public.authorize(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_user(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO authenticated;