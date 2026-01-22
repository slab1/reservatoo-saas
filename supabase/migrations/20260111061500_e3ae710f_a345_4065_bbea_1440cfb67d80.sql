-- Fix remaining "always true" RLS policies

-- 1. audit_logs - restrict to service role only
DROP POLICY IF EXISTS "Audit logs are insertable by service role" ON audit_logs;
CREATE POLICY "Audit logs insert by service role" ON audit_logs
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- 2. email_notifications - restrict UPDATE to service role
DROP POLICY IF EXISTS "System can update email notification status" ON email_notifications;
CREATE POLICY "Service role can update email notifications" ON email_notifications
FOR UPDATE
USING (auth.role() = 'service_role');

-- 3. ingredients - restrict INSERT to authenticated users with proper check
DROP POLICY IF EXISTS "ingredients_insert_authenticated" ON ingredients;
CREATE POLICY "ingredients_insert_authenticated" ON ingredients
FOR INSERT TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

-- 4. regional_audit_log - restrict to service role
DROP POLICY IF EXISTS "Audit logs are insertable by service role" ON regional_audit_log;
CREATE POLICY "Regional audit logs insert by service role" ON regional_audit_log
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- 5. sms_notifications - restrict UPDATE to service role
DROP POLICY IF EXISTS "System can update SMS notification status" ON sms_notifications;
CREATE POLICY "Service role can update SMS notifications" ON sms_notifications
FOR UPDATE
USING (auth.role() = 'service_role');

-- 6. table_status_history - restrict to authenticated staff
DROP POLICY IF EXISTS "System can insert table status history" ON table_status_history;
CREATE POLICY "Authenticated users can insert table status" ON table_status_history
FOR INSERT TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

-- 7. waitlist_entries - restrict to authenticated users or service role
DROP POLICY IF EXISTS "Anyone can join the waitlist via RPC" ON waitlist_entries;
CREATE POLICY "Authenticated users can join waitlist" ON waitlist_entries
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL OR auth.role() = 'service_role');

-- 8. waitlist_entries_audit - these are postgres role (internal), change to service_role pattern
DROP POLICY IF EXISTS "audit_delete_service_role" ON waitlist_entries_audit;
DROP POLICY IF EXISTS "audit_insert_from_db_owner" ON waitlist_entries_audit;
DROP POLICY IF EXISTS "audit_update_service_role" ON waitlist_entries_audit;

CREATE POLICY "audit_service_role_insert" ON waitlist_entries_audit
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "audit_service_role_update" ON waitlist_entries_audit
FOR UPDATE
USING (auth.role() = 'service_role');

CREATE POLICY "audit_service_role_delete" ON waitlist_entries_audit
FOR DELETE
USING (auth.role() = 'service_role');