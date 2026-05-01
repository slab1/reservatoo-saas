-- Migration to fix ALL Supabase security linter warnings
-- Generated for reservatoo-saas project

-- ============================================
-- 1. Fix Function Search Path Mutable
-- ============================================
-- Functions detected by linter as having mutable search_path

ALTER FUNCTION IF EXISTS public.reset_api_key_monthly_quota() 
SET search_path = public, pg_temp;

ALTER FUNCTION IF EXISTS public.exec_sql(sql_query text) 
SET search_path = public, pg_temp;

-- Also fix apply_search_path_security if it exists
ALTER FUNCTION IF EXISTS public.apply_search_path_security(function_name text, function_schema text) 
SET search_path = public, pg_temp;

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

-- Auth and role management functions
REVOKE EXECUTE ON FUNCTION public.add_user_role(uuid, text, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.apply_search_path_security(text, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.authorize() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.authorize(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.can_access_restaurant(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.can_manage_role() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.can_manage_role(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.can_manage_role(text, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.can_view_all_reservations() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_user_role() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_user_role(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.has_menu_category_permission() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.is_staff() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.user_has_role(uuid, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.user_has_role(bigint, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.user_roles() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.user_roles(uuid, text) FROM anon, public;

-- Booking and reservation functions
REVOKE EXECUTE ON FUNCTION public.auto_confirm_booking() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.auto_confirm_booking(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.audit_booking_changes() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_available_tables(uuid, date, time without time zone, integer) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_available_tables(location_id uuid, reservation_date date, reservation_time time without time zone, party_size integer) FROM anon, public;

-- Rating and review functions
REVOKE EXECUTE ON FUNCTION public.calculate_restaurant_rating() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.calculate_restaurant_rating(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.calculate_restaurant_rating_safe() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.increment_helpful_count(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.decrement_helpful_count(uuid) FROM anon, public;

-- Loyalty and points functions
REVOKE EXECUTE ON FUNCTION public.award_loyalty_points(uuid, integer, text, uuid) FROM anon, public;

-- Audit functions
REVOKE EXECUTE ON FUNCTION public.audit_regional_changes() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.audit_role_changes() FROM anon, public;

-- Partner and subscription functions
REVOKE EXECUTE ON FUNCTION public.get_partner_subscription_status(uuid) FROM anon, public;

-- Dynamic capacity function
REVOKE EXECUTE ON FUNCTION public.calculate_dynamic_capacity_wrapper(uuid, timestamp with time zone) FROM anon, public;

-- Stock management functions (trigger functions, should not be callable by users)
REVOKE EXECUTE ON FUNCTION public.update_stock_level_on_transaction() FROM anon, public;

-- Logging functions
REVOKE EXECUTE ON FUNCTION public.log_subscriber_access() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.log_chef_access() FROM anon, public;

-- ============================================
-- 4. Grant execute to authenticated role where needed
-- ============================================
-- Functions that authenticated users may need to call directly

GRANT EXECUTE ON FUNCTION public.authorize(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_restaurant(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_has_role(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_available_tables(uuid, date, time without time zone, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_restaurant_rating_safe() TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_helpful_count(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.decrement_helpful_count(uuid) TO authenticated;

-- ============================================
-- Notes
-- ============================================
-- 1. Functions used by triggers (handle_new_user, audit functions, etc.) 
--    don't need EXECUTE granted as they're called by the system
-- 2. The authorize() function is typically used in RLS policies and needs
--    to be accessible to the roles that query protected tables
-- 3. Test thoroughly after applying this migration
-- 4. Some functions may need different permissions based on your app's needs
