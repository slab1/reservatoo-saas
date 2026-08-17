-- Fix: grant EXECUTE on public.is_admin() to the API roles
-- RLS policies on profiles/user_roles call public.is_admin(); its
-- default EXECUTE was revoked, so anon AND authenticated get 42501
-- "permission denied for function is_admin" on policy evaluation.
-- is_admin() is SECURITY DEFINER, returns a boolean scoped to auth.uid().
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;
