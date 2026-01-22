-- Security Fixes Migration
-- Fixes: MISSING_RLS, DEFINER_OR_RPC_BYPASS, PUBLIC_DATA_EXPOSURE

-- ============================================
-- 1. FIX: Database functions with mutable search_path
-- ============================================

CREATE OR REPLACE FUNCTION public.increment_helpful_count(review_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.reviews
  SET helpful_count = helpful_count + 1
  WHERE id = review_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.decrement_helpful_count(review_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.reviews
  SET helpful_count = GREATEST(helpful_count - 1, 0)
  WHERE id = review_id;
END;
$$;

-- ============================================
-- 2. FIX: Add explicit anonymous blocking to tables with incomplete RLS
-- ============================================

-- capacity_monitoring - block anonymous access
DROP POLICY IF EXISTS "anon_block" ON capacity_monitoring;
CREATE POLICY "anon_block" ON capacity_monitoring
FOR ALL TO anon USING (false);

-- capacity_tolerance_settings - block anonymous access
DROP POLICY IF EXISTS "anon_block" ON capacity_tolerance_settings;
CREATE POLICY "anon_block" ON capacity_tolerance_settings
FOR ALL TO anon USING (false);

-- floor_plans - block anonymous access
DROP POLICY IF EXISTS "anon_block" ON floor_plans;
CREATE POLICY "anon_block" ON floor_plans
FOR ALL TO anon USING (false);

-- marketing_campaigns - block anonymous access
DROP POLICY IF EXISTS "anon_block" ON marketing_campaigns;
CREATE POLICY "anon_block" ON marketing_campaigns
FOR ALL TO anon USING (false);

-- marketing_subscribers - block anonymous access
DROP POLICY IF EXISTS "anon_block" ON marketing_subscribers;
CREATE POLICY "anon_block" ON marketing_subscribers
FOR ALL TO anon USING (false);

-- security_events - block anonymous access
DROP POLICY IF EXISTS "anon_block" ON security_events;
CREATE POLICY "anon_block" ON security_events
FOR ALL TO anon USING (false);

-- tables - block anonymous access
DROP POLICY IF EXISTS "anon_block" ON tables;
CREATE POLICY "anon_block" ON tables
FOR ALL TO anon USING (false);

-- roles - block anonymous access
DROP POLICY IF EXISTS "anon_block" ON roles;
CREATE POLICY "anon_block" ON roles
FOR ALL TO anon USING (false);

-- combination_table_members - block anonymous access
DROP POLICY IF EXISTS "anon_block" ON combination_table_members;
CREATE POLICY "anon_block" ON combination_table_members
FOR ALL TO anon USING (false);

-- ============================================
-- 3. FIX: Restrict notification INSERT policies to service_role
-- ============================================

-- notifications table
DROP POLICY IF EXISTS "System can insert notifications for users" ON notifications;
CREATE POLICY "Service role can insert notifications" ON notifications
FOR INSERT
WITH CHECK (auth.role() = 'service_role' OR auth.uid() = customer_id);

-- email_notifications table
DROP POLICY IF EXISTS "System can insert email notifications" ON email_notifications;
CREATE POLICY "Service role can insert email notifications" ON email_notifications
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- sms_notifications table - check if exists first
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'sms_notifications') THEN
    EXECUTE 'DROP POLICY IF EXISTS "System can insert SMS notifications" ON sms_notifications';
    EXECUTE 'CREATE POLICY "Service role can insert SMS notifications" ON sms_notifications FOR INSERT WITH CHECK (auth.role() = ''service_role'')';
  END IF;
END $$;

-- payment_logs table
DROP POLICY IF EXISTS "System can insert payment logs" ON payment_logs;
CREATE POLICY "Service role can insert payment logs" ON payment_logs
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- error_logs table - restrict to authenticated users only
DROP POLICY IF EXISTS "Anyone can insert error logs" ON error_logs;
CREATE POLICY "Authenticated users can insert error logs" ON error_logs
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);