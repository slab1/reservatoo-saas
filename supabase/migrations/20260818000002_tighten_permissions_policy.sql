-- Tighten permissions table policy to authenticated-only (2026-08-18)
-- linter: anon_security_definer_function_executable flagged has_role after
-- 20260818000001 granted it to anon (needed because the `permissions` policy
-- was roles={public}). The permissions table has no frontend callers and only
-- serves admin/user-management; anon must not evaluate it at all.
DROP POLICY IF EXISTS "Admins can manage permissions" ON public.permissions;
CREATE POLICY "Admins can manage permissions" ON public.permissions
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'superadmin'::text) OR has_role(auth.uid(), 'system_admin'::text));

-- has_role now only executable by signed-in users (policy + admin UI helpers)
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, text) FROM anon;