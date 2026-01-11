-- Security Fix: Restrict overly permissive INSERT and UPDATE policies on system tables
-- These tables should only be modified by service_role (backend/edge functions)

-- ============================================
-- FIX 1: Restrict INSERT policies on system tables
-- ============================================

-- error_logs: Keep authenticated users but add user_id check
DROP POLICY IF EXISTS "Anyone can insert error logs" ON public.error_logs;
DROP POLICY IF EXISTS "Authenticated users can insert error logs" ON public.error_logs;
CREATE POLICY "Authenticated users can insert own error logs" ON public.error_logs
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL AND (user_id IS NULL OR user_id = auth.uid()));

-- payment_logs: Restrict to service_role only
DROP POLICY IF EXISTS "System can insert payment logs" ON public.payment_logs;
DROP POLICY IF EXISTS "Service role can insert payment logs" ON public.payment_logs;
CREATE POLICY "Service role can insert payment logs" ON public.payment_logs
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- notifications: Restrict to service_role only
DROP POLICY IF EXISTS "System can insert notifications for users" ON public.notifications;
DROP POLICY IF EXISTS "Service role can insert notifications" ON public.notifications;
CREATE POLICY "Service role can insert notifications" ON public.notifications
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- email_notifications: Restrict to service_role only
DROP POLICY IF EXISTS "System can insert email notifications" ON public.email_notifications;
DROP POLICY IF EXISTS "Service role can insert email notifications" ON public.email_notifications;
CREATE POLICY "Service role can insert email notifications" ON public.email_notifications
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- sms_notifications: Restrict to service_role only
DROP POLICY IF EXISTS "System can insert SMS notifications" ON public.sms_notifications;
DROP POLICY IF EXISTS "Service role can insert sms notifications" ON public.sms_notifications;
CREATE POLICY "Service role can insert sms notifications" ON public.sms_notifications
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- ============================================
-- FIX 2: Restrict UPDATE policies on notification tables
-- ============================================

-- email_notifications: Restrict to service_role only
DROP POLICY IF EXISTS "System can update email notification status" ON public.email_notifications;
DROP POLICY IF EXISTS "Service role can update email notifications" ON public.email_notifications;
CREATE POLICY "Service role can update email notifications" ON public.email_notifications
FOR UPDATE
USING (auth.role() = 'service_role');

-- sms_notifications: Restrict to service_role only
DROP POLICY IF EXISTS "System can update SMS notification status" ON public.sms_notifications;
DROP POLICY IF EXISTS "Service role can update sms notifications" ON public.sms_notifications;
CREATE POLICY "Service role can update sms notifications" ON public.sms_notifications
FOR UPDATE
USING (auth.role() = 'service_role');