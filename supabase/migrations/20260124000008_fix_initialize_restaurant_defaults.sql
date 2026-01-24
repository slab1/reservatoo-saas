-- Fix initialize_restaurant_defaults function to use correct column names
-- The original function was referencing non-existent columns:
-- 1. "auto_confirm_reservations" in restaurant_settings
-- 2. "restaurant_id" in notification_preferences

CREATE OR REPLACE FUNCTION public.initialize_restaurant_defaults(p_restaurant_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- 1. Update restaurant with default settings
    -- Use the correct column name 'auto_confirm_bookings' and initialize booking_settings JSONB
    UPDATE public.restaurants
    SET 
        auto_confirm_bookings = false,
        booking_settings = COALESCE(booking_settings, '{}'::jsonb) || jsonb_build_object('auto_confirm_limit', 6),
        updated_at = now()
    WHERE id = p_restaurant_id;

    -- 2. Initialize notification preferences if needed
    -- Note: notification_preferences uses customer_id, not restaurant_id.
    -- If there's a separate table for restaurant notifications, it should be used here.
    -- For now, we'll just skip the broken insert into notification_preferences 
    -- and let the application handle it if it's customer-specific.
    
    -- If we wanted to initialize restaurant_settings (EAV style), we would do:
    -- INSERT INTO public.restaurant_settings (restaurant_id, setting_key, setting_value)
    -- VALUES (p_restaurant_id, 'auto_confirm_limit', '6')
    -- ON CONFLICT (restaurant_id, setting_key) DO NOTHING;
END;
$$;

-- Add a comment for documentation
COMMENT ON FUNCTION public.initialize_restaurant_defaults(uuid) IS 'Initializes default settings for a new restaurant, fixing old column references.';
