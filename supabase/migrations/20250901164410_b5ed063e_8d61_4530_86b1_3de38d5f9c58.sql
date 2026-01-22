-- Add missing RLS policies for chef_access_logs table to resolve linter warning

-- Add policy for admins to insert audit logs (system operations)
CREATE POLICY "System can insert chef access logs"
ON public.chef_access_logs
FOR INSERT
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text, 'system'::text]));