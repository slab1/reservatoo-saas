-- Update send_notifications to also alert restaurant staff
CREATE OR REPLACE FUNCTION public.send_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_customer_id UUID;
    v_restaurant_id UUID;
    v_new_json JSONB;
    v_staff_record RECORD;
BEGIN
    -- Convert NEW record to JSONB for safe field access
    v_new_json := to_jsonb(NEW);
    
    -- Extract IDs safely
    v_customer_id := (v_new_json->>'customer_id')::UUID;
    v_user_id := (v_new_json->>'user_id')::UUID;
    v_restaurant_id := (v_new_json->>'restaurant_id')::UUID;

    -- 1. Notify the Customer (Recipient)
    -- Determine the final ID to use for the customer/user record
    IF TG_TABLE_NAME IN ('reservations', 'waitlist', 'waitlist_entries') THEN
        v_user_id := COALESCE(v_customer_id, v_user_id);
    ELSE
        v_user_id := COALESCE(v_user_id, v_customer_id);
    END IF;

    -- If we have a direct recipient, insert the notification
    IF v_user_id IS NOT NULL THEN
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
        -- Notify all active staff for this restaurant
        FOR v_staff_record IN (
            SELECT user_id FROM public.restaurant_staff WHERE restaurant_id = v_restaurant_id AND is_active = true
            UNION
            -- Also notify the restaurant owner (admin_id)
            SELECT admin_id as user_id FROM public.restaurants WHERE id = v_restaurant_id
        ) LOOP
            -- Skip if the staff member is also the customer (unlikely but possible)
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
                    'A new reservation has been booked and requires your attention.',
                    jsonb_build_object(
                        'id', NEW.id,
                        'type', 'reservation',
                        'role', 'staff'
                    )
                );
            END IF;
        END LOOP;
    END IF;

    -- 3. Notify Staff on Receipt/Invoice Creation (Sent)
    IF TG_TABLE_NAME = 'invoices' AND TG_OP = 'INSERT' AND v_new_json->>'status' = 'sent' THEN
        -- Get restaurant_id from the related payment/reservation if not directly in invoice
        IF v_restaurant_id IS NULL THEN
            SELECT restaurant_id INTO v_restaurant_id 
            FROM public.payments 
            WHERE id = (v_new_json->>'payment_id')::UUID;
        END IF;

        IF v_restaurant_id IS NOT NULL THEN
            FOR v_staff_record IN (
                SELECT user_id FROM public.restaurant_staff WHERE restaurant_id = v_restaurant_id AND is_active = true
                UNION
                SELECT admin_id as user_id FROM public.restaurants WHERE id = v_restaurant_id
            ) LOOP
                INSERT INTO notifications (
                    user_id,
                    type,
                    title,
                    message,
                    data
                )
                VALUES (
                    v_staff_record.user_id,
                    'system_announcement',
                    'Receipt Review Needed',
                    'A new receipt has been generated and is ready for review.',
                    jsonb_build_object(
                        'id', NEW.id,
                        'type', 'invoice',
                        'role', 'staff'
                    )
                );
            END LOOP;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

-- Add trigger for invoices table
DROP TRIGGER IF EXISTS trg_send_notifications_invoices ON public.invoices;
CREATE TRIGGER trg_send_notifications_invoices
    AFTER INSERT OR UPDATE
    ON public.invoices
    FOR EACH ROW
    EXECUTE FUNCTION send_notifications();

