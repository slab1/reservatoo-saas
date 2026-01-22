-- Security Fix: Restrict overly permissive INSERT policies
-- These policies currently allow unauthenticated users to insert data

-- ============================================
-- FIX 1: marketing_subscribers - require email validation or auth
-- ============================================
DROP POLICY IF EXISTS "Anyone can subscribe to marketing" ON public.marketing_subscribers;
DROP POLICY IF EXISTS "Public can subscribe to marketing" ON public.marketing_subscribers;
CREATE POLICY "Authenticated users can subscribe to marketing" ON public.marketing_subscribers
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================
-- FIX 2: error_logs - require authenticated user with matching user_id
-- ============================================
DROP POLICY IF EXISTS "Anyone can insert error logs" ON public.error_logs;
DROP POLICY IF EXISTS "Authenticated users can insert error logs" ON public.error_logs;
DROP POLICY IF EXISTS "Authenticated users can insert own error logs" ON public.error_logs;
CREATE POLICY "Authenticated users can insert own error logs" ON public.error_logs
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL AND (user_id IS NULL OR user_id = auth.uid()));

-- ============================================
-- FIX 3: notifications - restrict to service_role only
-- ============================================
DROP POLICY IF EXISTS "System can insert notifications for users" ON public.notifications;
DROP POLICY IF EXISTS "Service role can insert notifications" ON public.notifications;
CREATE POLICY "Service role can insert notifications" ON public.notifications
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- ============================================
-- FIX 4: email_notifications - restrict to service_role only
-- ============================================
DROP POLICY IF EXISTS "System can insert email notifications" ON public.email_notifications;
DROP POLICY IF EXISTS "Service role can insert email notifications" ON public.email_notifications;
CREATE POLICY "Service role can insert email notifications" ON public.email_notifications
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- ============================================
-- FIX 5: sms_notifications - restrict to service_role only
-- ============================================
DROP POLICY IF EXISTS "System can insert SMS notifications" ON public.sms_notifications;
DROP POLICY IF EXISTS "Service role can insert sms notifications" ON public.sms_notifications;
CREATE POLICY "Service role can insert sms notifications" ON public.sms_notifications
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- ============================================
-- FIX 6: payment_logs - restrict to service_role only
-- ============================================
DROP POLICY IF EXISTS "System can insert payment logs" ON public.payment_logs;
DROP POLICY IF EXISTS "Service role can insert payment logs" ON public.payment_logs;
CREATE POLICY "Service role can insert payment logs" ON public.payment_logs
FOR INSERT
WITH CHECK (auth.role() = 'service_role');