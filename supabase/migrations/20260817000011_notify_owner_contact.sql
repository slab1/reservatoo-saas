-- Migration: Notify restaurant team when a customer submits a contact message
-- Date: 2026-08-17
-- Purpose: contact_messages is inserted by anon/authenticated users under RLS;
--          the owner must be told when their inbox gets a message. DB trigger
--          (SECURITY DEFINER) fans out to admin_id + owner_id + active staff of
--          the message's restaurant. Platform-level messages (restaurant_id NULL)
--          are skipped — they are handled in the admin ContactInbox.

CREATE OR REPLACE FUNCTION public.notify_restaurant_contact()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_rec RECORD;
    v_restaurant_name TEXT;
BEGIN
    IF NEW.restaurant_id IS NULL THEN
        RETURN NEW;
    END IF;

    SELECT name INTO v_restaurant_name FROM public.restaurants WHERE id = NEW.restaurant_id;

    FOR v_rec IN (
        SELECT admin_id AS user_id FROM public.restaurants WHERE id = NEW.restaurant_id AND admin_id IS NOT NULL
        UNION
        SELECT owner_id AS user_id FROM public.restaurants WHERE id = NEW.restaurant_id AND owner_id IS NOT NULL
        UNION
        SELECT user_id FROM public.restaurant_staff WHERE restaurant_id = NEW.restaurant_id AND is_active = true
    ) LOOP
        INSERT INTO notifications (
            user_id,
            type,
            title,
            message,
            data
        )
        VALUES (
            v_rec.user_id,
            'new_contact_message',
            'New Customer Message',
            'A customer sent ' || COALESCE(v_restaurant_name, 'your restaurant') || ' a message: ' || left(COALESCE(NEW.message, ''), 120),
            jsonb_build_object(
                'id', NEW.id,
                'type', 'contact_messages',
                'restaurant_id', NEW.restaurant_id,
                'recipient_role', 'staff'
            )
        );
    END LOOP;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_restaurant_contact ON public.contact_messages;
CREATE TRIGGER trg_notify_restaurant_contact
AFTER INSERT ON public.contact_messages
FOR EACH ROW EXECUTE FUNCTION public.notify_restaurant_contact();