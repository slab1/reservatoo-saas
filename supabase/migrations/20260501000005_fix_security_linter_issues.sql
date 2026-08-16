-- Migration to fix ALL Supabase security linter warnings
-- Generated for reservatoo-saas project

-- ============================================
-- 1. Fix Function Search Path Mutable
-- ============================================
-- Functions detected by linter as having mutable search_path

DO $$
BEGIN
  -- Fix reset_api_key_monthly_quota if it exists
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'reset_api_key_monthly_quota') THEN
    ALTER FUNCTION public.reset_api_key_monthly_quota() SET search_path = public, pg_temp;
  END IF;

  -- Fix exec_sql if it exists
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'exec_sql') THEN
    ALTER FUNCTION public.exec_sql(sql_query text) SET search_path = public, pg_temp;
  END IF;

  -- Fix apply_search_path_security if it exists
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'apply_search_path_security') THEN
    ALTER FUNCTION public.apply_search_path_security(function_name text, function_schema text) SET search_path = public, pg_temp;
  END IF;
END $$;

-- ============================================
-- 2. Fix Public Bucket Allows Listing
-- ============================================

-- Drop broad SELECT policies that allow listing all files in public buckets
DROP POLICY IF EXISTS "Public Access to Avatars" ON storage.objects;
DROP POLICY IF EXISTS "Public Access to Restaurant Images" ON storage.objects;

-- ============================================
-- 3. Fix SECURITY DEFINER Functions Executable by Anon
-- ============================================
-- Revoke EXECUTE from anon and public roles for all sensitive SECURITY DEFINER functions
-- Functions used in RLS policies (like authorize) may need to remain accessible

DO $$
DECLARE
  func_name text;
  func_sig text;
BEGIN
  -- Helper: revoke execute only if function exists
  PERFORM set_config('opencode.revoking', '', false);

  -- Auth and role management functions
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'add_user_role') THEN
    REVOKE EXECUTE ON FUNCTION public.add_user_role(uuid, text, uuid) FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'apply_search_path_security') THEN
    REVOKE EXECUTE ON FUNCTION public.apply_search_path_security(text, text) FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'authorize') THEN
    REVOKE EXECUTE ON FUNCTION public.authorize() FROM anon, public;
    REVOKE EXECUTE ON FUNCTION public.authorize(text) FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'can_access_restaurant') THEN
    REVOKE EXECUTE ON FUNCTION public.can_access_restaurant(uuid, uuid) FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'can_manage_role') THEN
    REVOKE EXECUTE ON FUNCTION public.can_manage_role() FROM anon, public;
    REVOKE EXECUTE ON FUNCTION public.can_manage_role(text) FROM anon, public;
    REVOKE EXECUTE ON FUNCTION public.can_manage_role(text, text) FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'can_view_all_reservations') THEN
    REVOKE EXECUTE ON FUNCTION public.can_view_all_reservations() FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'get_user_role') THEN
    REVOKE EXECUTE ON FUNCTION public.get_user_role() FROM anon, public;
    REVOKE EXECUTE ON FUNCTION public.get_user_role(uuid) FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'has_menu_category_permission') THEN
    REVOKE EXECUTE ON FUNCTION public.has_menu_category_permission() FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'is_staff') THEN
    REVOKE EXECUTE ON FUNCTION public.is_staff() FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'user_has_role') THEN
    REVOKE EXECUTE ON FUNCTION public.user_has_role(uuid, text) FROM anon, public;
    REVOKE EXECUTE ON FUNCTION public.user_has_role(bigint, text) FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'user_roles') THEN
    REVOKE EXECUTE ON FUNCTION public.user_roles() FROM anon, public;
    REVOKE EXECUTE ON FUNCTION public.user_roles(uuid, text) FROM anon, public;
  END IF;

  -- Booking and reservation functions
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'auto_confirm_booking') THEN
    REVOKE EXECUTE ON FUNCTION public.auto_confirm_booking() FROM anon, public;
    REVOKE EXECUTE ON FUNCTION public.auto_confirm_booking(uuid) FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'audit_booking_changes') THEN
    REVOKE EXECUTE ON FUNCTION public.audit_booking_changes() FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'get_available_tables') THEN
    REVOKE EXECUTE ON FUNCTION public.get_available_tables(uuid, date, time without time zone, integer) FROM anon, public;
    REVOKE EXECUTE ON FUNCTION public.get_available_tables(location_id uuid, reservation_date date, reservation_time time without time zone, party_size integer) FROM anon, public;
  END IF;

  -- Rating and review functions
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'calculate_restaurant_rating') THEN
    REVOKE EXECUTE ON FUNCTION public.calculate_restaurant_rating() FROM anon, public;
    REVOKE EXECUTE ON FUNCTION public.calculate_restaurant_rating(uuid) FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'calculate_restaurant_rating_safe') THEN
    REVOKE EXECUTE ON FUNCTION public.calculate_restaurant_rating_safe() FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'increment_helpful_count') THEN
    REVOKE EXECUTE ON FUNCTION public.increment_helpful_count(uuid) FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'decrement_helpful_count') THEN
    REVOKE EXECUTE ON FUNCTION public.decrement_helpful_count(uuid) FROM anon, public;
  END IF;

  -- Loyalty and points functions
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'award_loyalty_points') THEN
    REVOKE EXECUTE ON FUNCTION public.award_loyalty_points(uuid, integer, text, uuid) FROM anon, public;
  END IF;

  -- Audit functions
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'audit_regional_changes') THEN
    REVOKE EXECUTE ON FUNCTION public.audit_regional_changes() FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'audit_role_changes') THEN
    REVOKE EXECUTE ON FUNCTION public.audit_role_changes() FROM anon, public;
  END IF;

  -- Partner and subscription functions
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'get_partner_subscription_status') THEN
    REVOKE EXECUTE ON FUNCTION public.get_partner_subscription_status(uuid) FROM anon, public;
  END IF;

  -- Dynamic capacity function
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'calculate_dynamic_capacity_wrapper') THEN
    REVOKE EXECUTE ON FUNCTION public.calculate_dynamic_capacity_wrapper(uuid, timestamp with time zone) FROM anon, public;
  END IF;

  -- Stock management functions (trigger functions, should not be callable by users)
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'update_stock_level_on_transaction') THEN
    REVOKE EXECUTE ON FUNCTION public.update_stock_level_on_transaction() FROM anon, public;
  END IF;

  -- Logging functions
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'log_subscriber_access') THEN
    REVOKE EXECUTE ON FUNCTION public.log_subscriber_access() FROM anon, public;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'log_chef_access') THEN
    REVOKE EXECUTE ON FUNCTION public.log_chef_access() FROM anon, public;
  END IF;
END $$;

-- ============================================
-- 4. Grant execute to authenticated role where needed
-- ============================================
-- Functions that authenticated users may need to call directly

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'authorize') THEN
    GRANT EXECUTE ON FUNCTION public.authorize(text) TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'can_access_restaurant') THEN
    GRANT EXECUTE ON FUNCTION public.can_access_restaurant(uuid, uuid) TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'get_user_role') THEN
    GRANT EXECUTE ON FUNCTION public.get_user_role() TO authenticated;
    GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'is_staff') THEN
    GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'user_has_role') THEN
    GRANT EXECUTE ON FUNCTION public.user_has_role(uuid, text) TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'get_available_tables') THEN
    GRANT EXECUTE ON FUNCTION public.get_available_tables(uuid, date, time without time zone, integer) TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'calculate_restaurant_rating_safe') THEN
    GRANT EXECUTE ON FUNCTION public.calculate_restaurant_rating_safe() TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'increment_helpful_count') THEN
    GRANT EXECUTE ON FUNCTION public.increment_helpful_count(uuid) TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'decrement_helpful_count') THEN
    GRANT EXECUTE ON FUNCTION public.decrement_helpful_count(uuid) TO authenticated;
  END IF;
END $$;

-- ============================================
-- Notes
-- ============================================
-- 1. Functions used by triggers (handle_new_user, audit functions, etc.) 
--    don't need EXECUTE granted as they're called by the system
-- 2. The authorize() function is typically used in RLS policies and needs
--    to be accessible to the roles that query protected tables
-- 3. Test thoroughly after applying this migration
-- 4. Some functions may need different permissions based on your app's needs
