-- 20260818000008_account_deletion.sql
-- Right to erasure (GDPR Art. 17 / CCPA delete) — self-service account deletion.
--
-- delete_my_account():
--   1. GATE (block, never delete): the user still manages restaurants
--      (restaurants.admin_id / owner_id / user_id) or has a partner/billing row
--      (restaurant_partners.user_id is a NO ACTION FK to auth.users — deleting
--      would break billing linkage). Both active and inactive restaurants block:
--      transferring/archiving them first is the only way through, or the user
--      contacts privacy@reservatoo.com.
--   2. CLEANUP of tables whose FK to auth.users/profiles is NO ACTION (a bare
--      DELETE FROM auth.users would error out) or which have NO FK at all (rows
--      would silently orphan):
--        - authored content: reviews (+cascades likes/reports/replies),
--          review_likes, review_reports, contact_messages, chefs (+ chef_bookings)
--        - consumer data: loyalty points/transactions/redemptions,
--          customer_preferences, payment_methods (NOT NULL user_id → delete)
--        - financial records: orders + payments (payments.user_id is NOT NULL
--          and unconstrained → cannot be unlinked, must be deleted; cascades
--          invoices/payment_logs/refunds via their payment_id FKs)
--        - logs/audit tied to the user: audit_logs, security_events, error_logs,
--          api_usage_logs, regional_audit_log, role_change_audit,
--          subscription_features, tenant_*
--        - waitlist entries (waitlist.user_id is NO ACTION to profiles)
--        - table_availability_status rows for the user's reservations
--          (reservation_id is NO ACTION — would block the reservation cascade)
--        - audit-actor columns on OTHER people's rows are unlinked (SET NULL):
--          booking_audit_log.changed_by, refunds.processed_by,
--          social_media_posts.created_by, system_settings.updated_by,
--          table_status_history.changed_by, user_roles.assigned_by,
--          role_change_audit.changed_by, waitlist_audit.changed_by
--   3. DELETE FROM auth.users — cascades profiles (+ reservations via
--      profiles.user_id CASCADE, restaurant_staff, user_roles, user_favorites,
--      review_replies), api_keys (+ api_usage_logs via api_key_id),
--      notification_preferences, notifications, email/sms_notifications,
--      push_subscriptions. reservations.staff_id / special_events.user_id /
--      stock_transactions.created_by / contact_messages.user_id are SET NULL.
--   Any failure rolls the whole transaction back and returns ok:false with the
--   SQL error message (plpgsql EXCEPTION → implicit savepoint).

CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_rest int;
  v_partner int;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  -- ---- 1. Ownership / business gate (block, do not delete) ----
  SELECT count(*) INTO v_rest FROM public.restaurants
    WHERE admin_id = v_uid OR owner_id = v_uid OR user_id = v_uid;

  SELECT count(*) INTO v_partner FROM public.restaurant_partners
    WHERE user_id = v_uid;

  IF v_rest > 0 OR v_partner > 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'blocked_restaurants', v_rest,
      'blocked_partner', v_partner > 0,
      'message', 'You still manage ' || v_rest || ' restaurant(s)'
                 || CASE WHEN v_partner > 0
                         THEN ' and a partner billing account'
                         ELSE '' END
                 || '. Transfer or archive them first, or contact privacy@reservatoo.com for assistance.'
    );
  END IF;

  -- ---- 2. Cleanup of NO-ACTION / no-FK user-linked rows ----
  -- Authored content
  DELETE FROM public.reviews WHERE user_id = v_uid;          -- NO ACTION FK to auth.users
  DELETE FROM public.review_likes WHERE user_id = v_uid;     -- no FK
  DELETE FROM public.review_reports WHERE user_id = v_uid;   -- no FK, NOT NULL user_id
  DELETE FROM public.review_replies WHERE user_id = v_uid;   -- redundant (CASCADE) but explicit
  DELETE FROM public.contact_messages WHERE user_id = v_uid; -- SET NULL FK; explicit erasure
  DELETE FROM public.chef_bookings WHERE user_id = v_uid;    -- NO ACTION FK to auth.users
  DELETE FROM public.chefs WHERE user_id = v_uid;            -- after chef_bookings (chef_id -> chefs NO ACTION)
  DELETE FROM public.waitlist WHERE user_id = v_uid;         -- NO ACTION FK to profiles
  -- Consumer data (no FK / NOT NULL user_id → cannot unlink, must erase)
  DELETE FROM public.user_favorites WHERE user_id = v_uid;   -- redundant (CASCADE) but explicit
  DELETE FROM public.loyalty_points WHERE user_id = v_uid;
  DELETE FROM public.loyalty_points_transactions WHERE user_id = v_uid;
  DELETE FROM public.loyalty_redemptions WHERE user_id = v_uid;
  DELETE FROM public.customer_preferences WHERE user_id = v_uid;
  -- Financial records (payments.user_id is NOT NULL and has no FK at all →
  -- it can only be deleted, never unlinked; cascades invoices/payment_logs/refunds)
  DELETE FROM public.orders WHERE user_id = v_uid;
  DELETE FROM public.payments WHERE user_id = v_uid;        -- before payment_methods (payment_method_id -> payment_methods NO ACTION)
  DELETE FROM public.payment_methods WHERE user_id = v_uid;
  -- Logs / audit trails tied to the user (no FK or NO ACTION)
  DELETE FROM public.audit_logs WHERE user_id = v_uid;
  DELETE FROM public.security_events WHERE user_id = v_uid;
  DELETE FROM public.error_logs WHERE user_id = v_uid;
  DELETE FROM public.api_usage_logs WHERE user_id = v_uid;
  DELETE FROM public.regional_audit_log WHERE user_id = v_uid;
  DELETE FROM public.role_change_audit WHERE user_id = v_uid;
  DELETE FROM public.subscription_features WHERE user_id = v_uid;
  DELETE FROM public.tenant_isolation_settings WHERE user_id = v_uid;
  DELETE FROM public.tenant_resource_usage WHERE user_id = v_uid;  -- before quotas (quota_id -> tenant_resource_quotas NO ACTION)
  DELETE FROM public.tenant_resource_quotas WHERE user_id = v_uid;
  -- Unlink audit-actor columns (preserve history of OTHERS' records)
  UPDATE public.booking_audit_log SET changed_by = NULL WHERE changed_by = v_uid;
  UPDATE public.refunds SET processed_by = NULL WHERE processed_by = v_uid;
  UPDATE public.social_media_posts SET created_by = NULL WHERE created_by = v_uid;
  UPDATE public.system_settings SET updated_by = NULL WHERE updated_by = v_uid;
  UPDATE public.table_status_history SET changed_by = NULL WHERE changed_by = v_uid;
  UPDATE public.user_roles SET assigned_by = NULL WHERE assigned_by = v_uid;
  UPDATE public.role_change_audit SET changed_by = NULL WHERE changed_by = v_uid;
  UPDATE public.waitlist_audit SET changed_by = NULL WHERE changed_by = v_uid;
  -- table_availability_status.reservation_id is NO ACTION → it would block the
  -- reservation cascade; remove the user's rows first
  DELETE FROM public.table_availability_status t
  WHERE EXISTS (SELECT 1 FROM public.reservations r
                WHERE r.id = t.reservation_id AND r.user_id = v_uid);

  -- ---- 3. Delete the auth row (cascades everything else) ----
  -- Audit triggers (process_audit_log) fire during the cascade and try to
  -- INSERT into audit_logs with user_id = the user being deleted — FK violation
  -- (audit_logs_user_id_fkey → auth.users). Disable them for this statement;
  -- ALTER TABLE is transactional, so a rollback re-enables them automatically.
  ALTER TABLE public.profiles DISABLE TRIGGER audit_trigger_profiles;
  ALTER TABLE public.reservations DISABLE TRIGGER audit_trigger_reservations;
  ALTER TABLE public.reservations DISABLE TRIGGER trg_audit_booking_changes;
  ALTER TABLE public.chefs DISABLE TRIGGER audit_trigger_chefs;
  ALTER TABLE public.chef_bookings DISABLE TRIGGER audit_trigger_chef_bookings;
  ALTER TABLE public.restaurants DISABLE TRIGGER audit_trigger_restaurants;
  ALTER TABLE public.tables DISABLE TRIGGER audit_trigger_tables;
  ALTER TABLE public.restaurant_locations DISABLE TRIGGER audit_trigger_restaurant_locations;
  ALTER TABLE public.restaurant_settings DISABLE TRIGGER audit_trigger_restaurant_settings;
  ALTER TABLE public.availability_rules DISABLE TRIGGER audit_trigger_availability_rules;
  ALTER TABLE public.loyalty_programs DISABLE TRIGGER audit_trigger_loyalty_programs;
  ALTER TABLE public.loyalty_rewards DISABLE TRIGGER audit_trigger_loyalty_rewards;

  DELETE FROM auth.users WHERE id = v_uid;

  ALTER TABLE public.profiles ENABLE TRIGGER audit_trigger_profiles;
  ALTER TABLE public.reservations ENABLE TRIGGER audit_trigger_reservations;
  ALTER TABLE public.reservations ENABLE TRIGGER trg_audit_booking_changes;
  ALTER TABLE public.chefs ENABLE TRIGGER audit_trigger_chefs;
  ALTER TABLE public.chef_bookings ENABLE TRIGGER audit_trigger_chef_bookings;
  ALTER TABLE public.restaurants ENABLE TRIGGER audit_trigger_restaurants;
  ALTER TABLE public.tables ENABLE TRIGGER audit_trigger_tables;
  ALTER TABLE public.restaurant_locations ENABLE TRIGGER audit_trigger_restaurant_locations;
  ALTER TABLE public.restaurant_settings ENABLE TRIGGER audit_trigger_restaurant_settings;
  ALTER TABLE public.availability_rules ENABLE TRIGGER audit_trigger_availability_rules;
  ALTER TABLE public.loyalty_programs ENABLE TRIGGER audit_trigger_loyalty_programs;
  ALTER TABLE public.loyalty_rewards ENABLE TRIGGER audit_trigger_loyalty_rewards;

  RETURN jsonb_build_object('ok', true, 'deleted', true);

EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('ok', false, 'deleted', false, 'message', SQLERRM);
END;
$$;

-- Grants: authenticated only; anon and public must never be able to erase data.
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;

COMMENT ON FUNCTION public.delete_my_account() IS
  'Self-service account deletion (right to erasure). Blocks while the user manages restaurants or has a partner account; otherwise erases personal data and the auth.users row.';