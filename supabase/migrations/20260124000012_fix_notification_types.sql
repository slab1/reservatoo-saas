-- Fix send_notifications trigger function to use allowed notification types
-- The previous version used types that violated the notifications_type_check constraint.

CREATE OR REPLACE FUNCTION public.send_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_customer_id UUID;
    v_new_json JSONB;
BEGIN
    -- Convert NEW record to JSONB for safe field access
    v_new_json := to_jsonb(NEW);
    
    -- Extract customer_id and user_id safely
    v_customer_id := (v_new_json->>'customer_id')::UUID;
    v_user_id := (v_new_json->>'user_id')::UUID;

    -- Determine the final ID to use (preferring customer_id for reservations/waitlist)
    IF TG_TABLE_NAME IN ('reservations', 'waitlist', 'waitlist_entries') THEN
        v_user_id := COALESCE(v_customer_id, v_user_id);
    ELSE
        v_user_id := COALESCE(v_user_id, v_customer_id);
    END IF;

    -- If we still don't have a user_id, we can't send a notification
    IF v_user_id IS NULL THEN
        RETURN NEW;
    END IF;

    -- Insert notification with allowed types:
    -- 'reservation_confirmed', 'reservation_cancelled', 'table_ready', 'special_offer', 
    -- 'review_response', 'new_booking', 'reservation_reminder', 'system_announcement'
    INSERT INTO notifications (
        user_id,
        customer_id,
        type,
        title,
        message,
        data
    )
    VALUES (
        v_user_id,
        COALESCE(v_customer_id, v_user_id),
        CASE
            WHEN TG_TABLE_NAME = 'reservations' AND TG_OP = 'INSERT' THEN 'new_booking'
            WHEN TG_TABLE_NAME = 'reservations' AND v_new_json->>'status' = 'confirmed' THEN 'reservation_confirmed'
            WHEN TG_TABLE_NAME = 'reservations' AND v_new_json->>'status' = 'cancelled' THEN 'reservation_cancelled'
            WHEN TG_TABLE_NAME IN ('waitlist', 'waitlist_entries') AND v_new_json->>'status' = 'seated' THEN 'table_ready'
            ELSE 'system_announcement'
        END,
        CASE
            WHEN TG_TABLE_NAME = 'reservations' AND TG_OP = 'INSERT' THEN 'Booking Received'
            WHEN TG_TABLE_NAME IN ('waitlist', 'waitlist_entries') AND v_new_json->>'status' = 'seated' THEN 'Table Ready'
            ELSE 'Notification'
        END,
        CASE
            WHEN TG_TABLE_NAME = 'reservations' AND TG_OP = 'INSERT' THEN 'Your booking has been received'
            WHEN TG_TABLE_NAME = 'reservations' AND v_new_json->>'status' = 'confirmed' THEN 'Your booking has been confirmed'
            WHEN TG_TABLE_NAME IN ('waitlist', 'waitlist_entries') AND v_new_json->>'status' = 'seated' THEN 'Your table is ready'
            ELSE 'You have a new notification'
        END,
        jsonb_build_object(
            'id', NEW.id,
            'type', TG_TABLE_NAME,
            'status', v_new_json->>'status'
        )
    );

    RETURN NEW;
END;
$$;
