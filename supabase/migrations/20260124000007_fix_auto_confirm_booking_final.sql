
-- Final fix for reservation system errors
-- This migration addresses:
-- 1. "column r.auto_confirm_reservations does not exist" in auto_confirm_booking function
-- 2. Ensuring the correct column names are used for guest_count/party_size
-- 3. Syncing the trigger and function

-- 1. Drop existing trigger and functions to avoid conflicts and overloads
DROP TRIGGER IF EXISTS trg_auto_confirm_booking ON public.reservations;
DROP FUNCTION IF EXISTS public.auto_confirm_booking() CASCADE;
DROP FUNCTION IF EXISTS public.auto_confirm_booking(uuid) CASCADE;

-- 2. Re-create the auto_confirm_booking trigger function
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
    -- Using the correct column name 'auto_confirm_bookings'
    SELECT 
        r.auto_confirm_bookings,
        (r.booking_settings->>'auto_confirm_limit')::INTEGER INTO restaurant_auto_confirm, auto_confirm_limit
    FROM public.restaurants r
    WHERE r.id = NEW.restaurant_id;

    -- Auto confirm if enabled and party size is within limit
    -- Support both guest_count and party_size columns if they exist
    IF COALESCE(restaurant_auto_confirm, false) AND (auto_confirm_limit IS NULL OR COALESCE(NEW.guest_count, NEW.party_size, 0) <= auto_confirm_limit) THEN
        NEW.status = 'confirmed';
        
        -- Insert into notifications if the notifications table exists
        IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'notifications') THEN
            INSERT INTO public.notifications (user_id, type, title, message, data)
            VALUES (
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

-- 3. Re-create the trigger
CREATE TRIGGER trg_auto_confirm_booking
    BEFORE INSERT ON public.reservations
    FOR EACH ROW
    EXECUTE FUNCTION public.auto_confirm_booking();

-- 4. Re-create the RPC version for manual confirmation if needed
CREATE OR REPLACE FUNCTION public.auto_confirm_booking(p_booking_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.reservations
    SET status = 'confirmed', updated_at = now()
    WHERE id = p_booking_id
    AND status = 'pending'
    AND EXISTS (
        SELECT 1 FROM public.restaurants r
        WHERE r.id = reservations.restaurant_id
        AND r.auto_confirm_bookings = true
        AND (
            (r.booking_settings->>'auto_confirm_limit') IS NULL 
            OR (r.booking_settings->>'auto_confirm_limit')::INTEGER >= COALESCE(reservations.guest_count, reservations.party_size, 0)
        )
    );
END;
$$;
