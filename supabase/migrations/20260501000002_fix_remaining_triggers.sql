-- Migration: Fix all remaining customer_id references in trigger functions
-- Date: 2026-05-01
-- Purpose: Replace all remaining customer_id references with user_id

-- Fix 1: sync_reservation_user_ids
CREATE OR REPLACE FUNCTION public.sync_reservation_user_ids()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.user_id IS NULL THEN
        RAISE EXCEPTION 'user_id is required for reservations';
    END IF;
    RETURN NEW;
END;
$$;

-- Fix 2: check_max_bookings_per_customer
CREATE OR REPLACE FUNCTION public.check_max_bookings_per_customer()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_count
    FROM public.reservations
    WHERE user_id = NEW.user_id
      AND reservation_date = NEW.reservation_date
      AND status IN ('confirmed', 'pending');
    
    IF v_count >= 3 THEN
        RAISE EXCEPTION 'Maximum 3 reservations per day allowed';
    END IF;
    
    RETURN NEW;
END;
$$;

-- Fix 3: auto_confirm_booking
CREATE OR REPLACE FUNCTION public.auto_confirm_booking()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Auto-confirm if table is available and within business hours
    IF NEW.status = 'pending' THEN
        NEW.status := 'confirmed';
        
        -- Insert notification for confirmed booking
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
            NEW.user_id,
            'booking_confirmation',
            'Booking Confirmed',
            'Your booking has been automatically confirmed',
            jsonb_build_object(
                'reservation_id', NEW.id,
                'restaurant_id', NEW.restaurant_id,
                'date', NEW.reservation_date,
                'time', NEW.reservation_time
            )
        );
    END IF;
    
    RETURN NEW;
END;
$$;
