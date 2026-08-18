-- 20260818000007_user_data_export.sql
-- Right to data portability (Privacy Policy promise).
-- Self-service exporter: authenticated user pulls every table section that
-- references them, as a single JSONB document (GDPR Art. 20 style).
--
-- Only tables that exist in this schema are included (verified against
-- src/integrations/supabase/types.ts + live information_schema).
-- api_keys: key_hash is deliberately dropped (it is a SHA-256 hash of the
-- secret, but exposing it is unnecessary — the raw key is unrecoverable).
-- restaurant_partners: billing internals (stripe ids, tax_id, address) are
-- masked — only business contact + plan/status info is exported.

CREATE OR REPLACE FUNCTION public.export_my_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_result jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  SELECT jsonb_build_object(
    'exported_at', now(),
    'user_id', v_uid,
    'profile', (SELECT to_jsonb(p) FROM public.profiles p WHERE p.id = v_uid),
    'roles', (SELECT COALESCE(jsonb_agg(to_jsonb(r)), '[]'::jsonb)
              FROM public.user_roles r WHERE r.user_id = v_uid),
    'restaurants_owned', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
                              'id', r.id, 'name', r.name, 'slug', r.slug,
                              'status', r.status, 'is_active', r.is_active,
                              'plan_id', r.plan_id, 'created_at', r.created_at,
                              'updated_at', r.updated_at, 'email', r.email,
                              'phone', r.phone)), '[]'::jsonb)
              FROM public.restaurants r
              WHERE r.admin_id = v_uid OR r.owner_id = v_uid OR r.user_id = v_uid),
    'restaurant_partner', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
                              'id', p.id, 'business_name', p.business_name,
                              'contact_name', p.contact_name,
                              'business_email', p.business_email,
                              'business_phone', p.business_phone,
                              'business_license', p.business_license,
                              'onboarding_completed', p.onboarding_completed,
                              'subscription_plan_id', p.subscription_plan_id,
                              'subscription_status', p.subscription_status,
                              'subscription_start_date', p.subscription_start_date,
                              'subscription_end_date', p.subscription_end_date,
                              'trial_end_date', p.trial_end_date,
                              'created_at', p.created_at)), '[]'::jsonb)
              FROM public.restaurant_partners p WHERE p.user_id = v_uid),
    'reservations', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
                          'id', r.id, 'restaurant_id', r.restaurant_id,
                          'restaurant_name', rr.name,
                          'reservation_date', r.reservation_date,
                          'reservation_time', r.reservation_time,
                          'guest_count', r.guest_count, 'party_size', r.party_size,
                          'status', r.status, 'payment_status', r.payment_status,
                          'total_amount', r.total_amount,
                          'special_requests', r.special_requests,
                          'created_at', r.created_at, 'confirmed_at', r.confirmed_at,
                          'cancelled_at', r.cancelled_at)), '[]'::jsonb)
              FROM public.reservations r
              LEFT JOIN public.restaurants rr ON rr.id = r.restaurant_id
              WHERE r.user_id = v_uid),
    'favorites', (SELECT COALESCE(jsonb_agg(to_jsonb(f)), '[]'::jsonb)
                  FROM public.user_favorites f WHERE f.user_id = v_uid),
    'reviews', (SELECT COALESCE(jsonb_agg(to_jsonb(rv)), '[]'::jsonb)
                FROM public.reviews rv WHERE rv.user_id = v_uid),
    'review_likes', (SELECT COALESCE(jsonb_agg(to_jsonb(rl)), '[]'::jsonb)
                     FROM public.review_likes rl WHERE rl.user_id = v_uid),
    'review_replies', (SELECT COALESCE(jsonb_agg(to_jsonb(rr)), '[]'::jsonb)
                       FROM public.review_replies rr WHERE rr.user_id = v_uid),
    'contact_messages', (SELECT COALESCE(jsonb_agg(to_jsonb(cm)), '[]'::jsonb)
                         FROM public.contact_messages cm WHERE cm.user_id = v_uid),
    'api_keys', (SELECT COALESCE(jsonb_agg(to_jsonb(ak) - 'key_hash'), '[]'::jsonb)
                 FROM public.api_keys ak WHERE ak.user_id = v_uid),
    'notification_preferences', (SELECT COALESCE(jsonb_agg(to_jsonb(np)), '[]'::jsonb)
                                 FROM public.notification_preferences np
                                 WHERE np.user_id = v_uid),
    'waitlist_entries', (SELECT COALESCE(jsonb_agg(to_jsonb(w)), '[]'::jsonb)
                         FROM public.waitlist w WHERE w.user_id = v_uid),
    'loyalty_points', (SELECT COALESCE(jsonb_agg(to_jsonb(lp)), '[]'::jsonb)
                       FROM public.loyalty_points lp WHERE lp.user_id = v_uid),
    'loyalty_points_transactions', (SELECT COALESCE(jsonb_agg(to_jsonb(lpt)), '[]'::jsonb)
                                    FROM public.loyalty_points_transactions lpt
                                    WHERE lpt.user_id = v_uid),
    'loyalty_redemptions', (SELECT COALESCE(jsonb_agg(to_jsonb(lr)), '[]'::jsonb)
                            FROM public.loyalty_redemptions lr WHERE lr.user_id = v_uid),
    'customer_preferences', (SELECT COALESCE(jsonb_agg(to_jsonb(cp)), '[]'::jsonb)
                             FROM public.customer_preferences cp WHERE cp.user_id = v_uid),
    'api_usage_logs', (SELECT COALESCE(jsonb_agg(to_jsonb(au)), '[]'::jsonb)
                       FROM public.api_usage_logs au WHERE au.user_id = v_uid)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

-- Grants: authenticated only (anon must never reach personal data).
GRANT EXECUTE ON FUNCTION public.export_my_data() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.export_my_data() FROM PUBLIC, anon;

COMMENT ON FUNCTION public.export_my_data() IS
  'Self-service data export (right to portability). Returns a single JSONB document with all data linked to the calling user.';