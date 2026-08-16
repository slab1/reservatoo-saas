-- Migration: Fix send_notifications trigger function
-- Date: 2026-05-01
-- Purpose: Fix trigger that references non-existent customer_id column in notifications table
--          This prevents reservations from being created due to trigger failure

-- Replace the broken send_notifications function with a corrected version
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

    -- 2. Notify Restaurant Staff for NEW Bookings
    IF v_restaurant_id IS NOT NULL AND TG_OP = 'INSERT' AND TG_TABLE_NAME = 'reservations' THEN
        FOR v_staff_record IN (
            SELECT user_id FROM public.restaurant_staff WHERE restaurant_id = v_restaurant_id AND is_active = true
            UNION
            SELECT admin_id as user_id FROM public.restaurants WHERE id = v_restaurant_id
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

-- Also fix any other trigger functions that reference customer_id
-- Fix the audit_booking_changes function if it references customer_id
CREATE OR REPLACE FUNCTION public.audit_booking_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO booking_audit_log (
            booking_id,
            changed_by,
            change_type,
            old_data,
            new_data,
            changed_at
        ) VALUES (
            NEW.id,
            NEW.user_id,
            'created',
            NULL,
            to_jsonb(NEW),
            NOW()
        );
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO booking_audit_log (
            booking_id,
            changed_by,
            change_type,
            old_data,
            new_data,
            changed_at
        ) VALUES (
            NEW.id,
            NEW.user_id,
            'updated',
            to_jsonb(OLD),
            to_jsonb(NEW),
            NOW()
        );
    END IF;
    RETURN NEW;
END;
$$;
