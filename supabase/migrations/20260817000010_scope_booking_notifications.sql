-- Migration: Scope booking notifications to the actual restaurant's team
-- Date: 2026-08-17
-- Purpose: The DB trigger trg_send_notifications_reservations already notifies the
--          booking restaurant's staff (restaurant_staff + restaurants.admin_id).
--          1) Add restaurants.owner_id to the staff union so the canonical owner
--             always receives the restaurant-scoped alert (3 live restaurants
--             have legacy user_id != admin_id; owner_id is the source of truth).
--          2) (Client-side counterpart) notifyAdminsOfNewBooking must be narrowed
--             to platform admins only — see notification-service.ts.

CREATE OR REPLACE FUNCTION public.send_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_restaurant_id UUID;
    v_new_json JSONB;
    v_staff_record RECORD;
BEGIN
    -- Convert NEW record to JSONB for safe field access
    v_new_json := to_jsonb(NEW);

    -- Extract IDs safely
    v_user_id := (v_new_json->>'user_id')::UUID;
    v_restaurant_id := (v_new_json->>'restaurant_id')::UUID;

    -- 1. Notify the Customer
    IF v_user_id IS NOT NULL THEN
        INSERT INTO notifications (
            user_id,
            type,
            title,
            message,
            data
        )
        VALUES (
            v_user_id,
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
                ELSE 'You have a new update'
            END,
            jsonb_build_object(
                'id', NEW.id,
                'type', TG_TABLE_NAME,
                'status', v_new_json->>'status',
                'recipient_role', 'customer'
            )
        );
    END IF;

    -- 2. Notify Restaurant Staff for NEW Bookings (scoped to THIS restaurant)
    IF v_restaurant_id IS NOT NULL AND TG_OP = 'INSERT' AND TG_TABLE_NAME = 'reservations' THEN
        FOR v_staff_record IN (
            SELECT user_id FROM public.restaurant_staff WHERE restaurant_id = v_restaurant_id AND is_active = true
            UNION
            SELECT admin_id AS user_id FROM public.restaurants WHERE id = v_restaurant_id AND admin_id IS NOT NULL
            UNION
            SELECT owner_id AS user_id FROM public.restaurants WHERE id = v_restaurant_id AND owner_id IS NOT NULL
        ) LOOP
            IF v_staff_record.user_id != COALESCE(v_user_id, '00000000-0000-0000-0000-000000000000'::UUID) THEN
                INSERT INTO notifications (
                    user_id,
                    type,
                    title,
                    message,
                    data
                )
                VALUES (
                    v_staff_record.user_id,
                    'new_booking',
                    'New Reservation Alert',
                    'A new reservation has been made at your restaurant',
                    jsonb_build_object(
                        'id', NEW.id,
                        'type', TG_TABLE_NAME,
                        'status', v_new_json->>'status',
                        'recipient_role', 'staff'
                    )
                );
            END IF;
        END LOOP;
    END IF;

    RETURN NEW;
END;
$$;