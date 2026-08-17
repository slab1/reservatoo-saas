-- Fix: grant EXECUTE on public.is_admin() to the API roles
-- WHY: RLS policies on profiles/user_roles call public.is_admin();
-- its default EXECUTE was revoked, so anon AND authenticated users
-- get 42501 "permission denied for function is_admin" on any query
-- that evaluates those policies (e.g. profile load).
-- is_admin() is SECURITY DEFINER and only returns a boolean scoped
-- to auth.uid() — safe to expose to anon/authenticated.
-- Paste this in the Supabase dashboard SQL editor.
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;
