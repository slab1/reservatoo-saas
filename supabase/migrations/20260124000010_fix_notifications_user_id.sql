-- Fix notifications table and related functions
-- The notifications table currently has 'customer_id' but functions are using 'user_id'

DO $$
BEGIN
    -- Add user_id column to notifications if it doesn't exist, as an alias for customer_id
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='notifications' AND column_name='user_id') THEN
        ALTER TABLE public.notifications ADD COLUMN user_id UUID;
        -- Sync existing data
        UPDATE public.notifications SET user_id = customer_id WHERE user_id IS NULL;
    END IF;

    -- Ensure customer_id is also kept in sync if one is updated (optional but good for compatibility)
END $$;

-- Update auto_confirm_booking function to be robust
CREATE OR REPLACE FUNCTION public.auto_confirm_booking()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    restaurant_auto_confirm BOOLEAN;
    auto_confirm_limit INTEGER;
BEGIN
    -- Get restaurant settings from the restaurants table
    SELECT 
        r.auto_confirm_bookings,
        (r.booking_settings->>'auto_confirm_limit')::INTEGER INTO restaurant_auto_confirm, auto_confirm_limit
    FROM public.restaurants r
    WHERE r.id = NEW.restaurant_id;

    -- Auto confirm if enabled and party size is within limit
    IF COALESCE(restaurant_auto_confirm, false) AND (auto_confirm_limit IS NULL OR COALESCE(NEW.guest_count, NEW.party_size, 0) <= auto_confirm_limit) THEN
        NEW.status = 'confirmed';
        
        -- Insert into notifications if the notifications table exists
        IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'notifications') THEN
            -- Use both user_id and customer_id for maximum compatibility during transition
            INSERT INTO public.notifications (user_id, customer_id, type, title, message, data)
            VALUES (
                NEW.customer_id,
                NEW.customer_id,
                'booking_confirmation',
                'Booking Confirmed',
                'Your booking has been automatically confirmed',
                jsonb_build_object(
                    'booking_id', NEW.id,
                    'restaurant_id', NEW.restaurant_id,
                    'reservation_date', NEW.reservation_date,
                    'reservation_time', NEW.reservation_time
                )
            );
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

-- Fix send_notifications function
CREATE OR REPLACE FUNCTION public.send_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Insert notification based on the event type
    INSERT INTO notifications (
        user_id,
        customer_id,
        type,
        title,
        message,
        data
    )
    SELECT
        CASE
            WHEN TG_TABLE_NAME = 'reservations' THEN NEW.customer_id
            WHEN TG_TABLE_NAME = 'waitlist' THEN NEW.customer_id
            ELSE COALESCE(NEW.customer_id, NEW.user_id)
        END,
        CASE
            WHEN TG_TABLE_NAME = 'reservations' THEN NEW.customer_id
            WHEN TG_TABLE_NAME = 'waitlist' THEN NEW.customer_id
            ELSE COALESCE(NEW.customer_id, NEW.user_id)
        END,
        CASE
            WHEN TG_TABLE_NAME = 'reservations' AND TG_OP = 'INSERT' THEN 'booking_confirmation'
            WHEN TG_TABLE_NAME = 'reservations' AND NEW.status = 'confirmed' THEN 'booking_confirmed'
            WHEN TG_TABLE_NAME = 'waitlist' AND NEW.status = 'seated' THEN 'waitlist_ready'
            ELSE 'general'
        END,
        CASE
            WHEN TG_TABLE_NAME = 'reservations' AND TG_OP = 'INSERT' THEN 'Booking Received'
            WHEN TG_TABLE_NAME = 'waitlist' AND NEW.status = 'seated' THEN 'Table Ready'
            ELSE 'Notification'
        END,
        CASE
            WHEN TG_TABLE_NAME = 'reservations' AND TG_OP = 'INSERT' THEN 'Your booking has been received'
            WHEN TG_TABLE_NAME = 'reservations' AND NEW.status = 'confirmed' THEN 'Your booking has been confirmed'
            WHEN TG_TABLE_NAME = 'waitlist' AND NEW.status = 'seated' THEN 'Your table is ready'
            ELSE 'You have a new notification'
        END,
        jsonb_build_object(
            'id', NEW.id,
            'type', TG_TABLE_NAME,
            'status', NEW.status
        );

    RETURN NEW;
END;
$$;

-- Fix the other send_notifications (RPC version)
CREATE OR REPLACE FUNCTION public.send_notifications(
    p_user_id uuid,
    p_type text,
    p_title text,
    p_message text,
    p_data jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications(user_id, customer_id, type, title, message, data, read, created_at)
  VALUES (p_user_id, p_user_id, p_type, p_title, p_message, p_data, false, now());
END;
$$;
