-- Function to check table availability
CREATE OR REPLACE FUNCTION public.check_table_availability(
    restaurant_id UUID,
    reservation_date DATE,
    reservation_time TIME,
    party_size INTEGER,
    duration INTERVAL DEFAULT '90 minutes'::INTERVAL
)
RETURNS TABLE (
    table_id UUID,
    capacity INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    WITH occupied_tables AS (
        SELECT DISTINCT t.id
        FROM tables t
        JOIN reservations b ON b.table_id = t.id
        WHERE b.restaurant_id = $1
        AND b.reservation_date = $2
        AND b.status NOT IN ('cancelled', 'no_show')
        AND (
            ($3::TIME, ($3::TIME + $5))
            OVERLAPS 
            (b.reservation_time, (b.reservation_time + COALESCE(b.estimated_duration, interval '90 minutes')))
        )
    )
    SELECT t.id, t.capacity
    FROM tables t
    WHERE t.restaurant_id = $1
    AND t.is_available = true
    AND t.min_party_size <= $4
    AND t.max_party_size >= $4
    AND t.id NOT IN (SELECT id FROM occupied_tables)
    ORDER BY t.capacity ASC;
END;
$$;

-- Function to calculate restaurant rating
CREATE OR REPLACE FUNCTION public.calculate_restaurant_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_rating DECIMAL;
BEGIN
    SELECT 
        ROUND(
            AVG(
                (COALESCE(food_rating, 0) + 
                 COALESCE(service_rating, 0) + 
                 COALESCE(ambiance_rating, 0) + 
                 COALESCE(value_rating, 0)) / 
                NULLIF(
                    (CASE WHEN food_rating IS NOT NULL THEN 1 ELSE 0 END +
                     CASE WHEN service_rating IS NOT NULL THEN 1 ELSE 0 END +
                     CASE WHEN ambiance_rating IS NOT NULL THEN 1 ELSE 0 END +
                     CASE WHEN value_rating IS NOT NULL THEN 1 ELSE 0 END),
                    0
                )
            )::NUMERIC, 
            2
        )
    INTO new_rating
    FROM reviews
    WHERE restaurant_id = NEW.restaurant_id
    AND status = 'approved';

    UPDATE restaurants
    SET rating = COALESCE(new_rating, 0),
        review_count = (SELECT COUNT(*) FROM reviews WHERE restaurant_id = NEW.restaurant_id AND status = 'approved')
    WHERE id = NEW.restaurant_id;

    RETURN NEW;
END;
$$;

-- Function to find available time slots
CREATE OR REPLACE FUNCTION public.find_available_time_slots(
    restaurant_id UUID,
    search_date DATE,
    party_size INTEGER
)
RETURNS TABLE (
    available_time TIME,
    available_tables JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    restaurant_settings RECORD;
    opening_time TIME;
    closing_time TIME;
    interval_minutes INTEGER = 30; -- Time slot interval
BEGIN
    -- Get restaurant settings
    SELECT * INTO restaurant_settings
    FROM restaurant_settings
    WHERE restaurant_settings.restaurant_id = $1;

    -- Get operating hours for the day
    SELECT 
        ts.start_time, ts.end_time INTO opening_time, closing_time
    FROM time_slots ts
    WHERE ts.restaurant_id = $1
    AND ts.day_of_week = EXTRACT(DOW FROM $2);

    RETURN QUERY
    WITH RECURSIVE time_slots AS (
        SELECT opening_time AS slot_time
        UNION ALL
        SELECT slot_time + (interval_minutes * INTERVAL '1 minute')
        FROM time_slots
        WHERE slot_time + (interval_minutes * INTERVAL '1 minute') <= closing_time - restaurant_settings.default_seating_duration * INTERVAL '1 minute'
    )
    SELECT 
        ts.slot_time,
        jsonb_agg(
            jsonb_build_object(
                'table_id', t.id,
                'capacity', t.capacity
            )
        ) AS available_tables
    FROM time_slots ts
    CROSS JOIN LATERAL check_table_availability($1, $2, ts.slot_time, $3) t
    GROUP BY ts.slot_time
    HAVING COUNT(*) > 0
    ORDER BY ts.slot_time;
END;
$$;

-- Function to auto confirm booking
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
    -- Get restaurant settings
    SELECT 
        r.auto_confirm_reservations,
        rs.auto_confirm_limit INTO restaurant_auto_confirm, auto_confirm_limit
    FROM restaurants r
    JOIN restaurant_settings rs ON rs.restaurant_id = r.id
    WHERE r.id = NEW.restaurant_id;

    -- Auto confirm if enabled and party size is within limit
    IF restaurant_auto_confirm AND (auto_confirm_limit IS NULL OR NEW.party_size <= auto_confirm_limit) THEN
        NEW.status = 'confirmed';
        
        -- Insert into notifications
        INSERT INTO notifications (user_id, type, title, message, data)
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

    RETURN NEW;
END;
$$;

-- Function to handle booking conflicts
CREATE OR REPLACE FUNCTION public.handle_booking_conflicts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    conflict_count INTEGER;
    v_table_ids UUID[];
BEGIN
    -- Get all affected table IDs for the new booking
    IF NEW.combination_id IS NOT NULL THEN
        SELECT table_ids INTO v_table_ids FROM public.table_combinations WHERE id = NEW.combination_id;
    ELSE
        v_table_ids := ARRAY[NEW.table_id];
    END IF;

    -- Check for overlapping reservations
    SELECT COUNT(*) INTO conflict_count
    FROM reservations b
    WHERE b.id <> NEW.id
    AND b.reservation_date = NEW.reservation_date
    AND b.status NOT IN ('cancelled', 'no_show', 'completed')
    AND (
        -- Check if single table matches
        (b.table_id = ANY(v_table_ids))
        OR 
        -- Check if combination contains any of the tables
        (b.combination_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.table_combinations tc 
            WHERE tc.id = b.combination_id 
            AND EXISTS (SELECT 1 FROM unnest(tc.table_ids) AS tid WHERE tid = ANY(v_table_ids))
        ))
    )
    AND (
        (NEW.reservation_time, (NEW.reservation_time + COALESCE(NEW.estimated_duration, interval '90 minutes')))
        OVERLAPS 
        (b.reservation_time, (b.reservation_time + COALESCE(b.estimated_duration, interval '90 minutes')))
    );

    IF conflict_count > 0 THEN
        RAISE EXCEPTION 'Booking conflict detected';
    END IF;

    RETURN NEW;
END;
$$;

-- Function to manage waitlist
CREATE OR REPLACE FUNCTION public.manage_waitlist(
    restaurant_id UUID,
    needed_capacity INTEGER,
    within_minutes INTEGER DEFAULT 30
)
RETURNS TABLE (
    waitlist_id UUID,
    customer_id UUID,
    party_size INTEGER,
    wait_duration INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    WITH available_capacity AS (
        SELECT 
            COALESCE(SUM(t.capacity), 0) as total_capacity,
            COUNT(t.id) as table_count
        FROM tables t
        WHERE t.restaurant_id = $1
        AND t.is_available = true
    ),
    current_occupancy AS (
        SELECT COALESCE(SUM(b.party_size), 0) as occupied_seats
        FROM reservations b
        WHERE b.restaurant_id = $1
        AND b.status = 'seated'
    )
    SELECT 
        w.id,
        w.customer_id,
        w.party_size,
        EXTRACT(EPOCH FROM (now() - w.join_time))/60::INTEGER as wait_duration
    FROM waitlist w
    CROSS JOIN available_capacity ac
    CROSS JOIN current_occupancy co
    WHERE w.restaurant_id = $1
    AND w.status = 'waiting'
    AND (ac.total_capacity - co.occupied_seats) >= needed_capacity
    AND EXTRACT(EPOCH FROM (now() - w.join_time))/60 <= $3
    ORDER BY w.join_time ASC;
END;
$$;

-- Function to send notifications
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
        type,
        title,
        message,
        data
    )
    SELECT
        CASE
            WHEN TG_TABLE_NAME = 'reservations' THEN NEW.customer_id
            WHEN TG_TABLE_NAME = 'waitlist' THEN NEW.customer_id
            ELSE NEW.user_id
        END,
        CASE
            WHEN TG_TABLE_NAME = 'reservations' AND TG_OP = 'INSERT' THEN 'booking_confirmation'
            WHEN TG_TABLE_NAME = 'reservations' AND NEW.status = 'confirmed' THEN 'booking_confirmed'
            WHEN TG_TABLE_NAME = 'waitlist' AND NEW.status = 'seated' THEN 'waitlist_ready'
            ELSE 'general'
        END,
        CASE
            WHEN TG_TABLE_NAME = 'reservations' AND TG_OP = 'INSERT' THEN 'Booking Received'
            WHEN TG_TABLE_NAME = 'reservations' AND NEW.status = 'confirmed' THEN 'Booking Confirmed'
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

-- Function to audit booking changes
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
            new_data
        ) VALUES (
            NEW.id,
            auth.uid(),
            'created',
            NULL,
            row_to_json(NEW)::jsonb
        );
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO booking_audit_log (
            booking_id,
            changed_by,
            change_type,
            old_data,
            new_data
        ) VALUES (
            NEW.id,
            auth.uid(),
            CASE
                WHEN NEW.status = 'cancelled' THEN 'cancelled'
                WHEN NEW.status = 'seated' THEN 'seated'
                WHEN NEW.status = 'completed' THEN 'completed'
                ELSE 'updated'
            END,
            row_to_json(OLD)::jsonb,
            row_to_json(NEW)::jsonb
        );
    END IF;

    RETURN NEW;
END;
$$;

-- Create triggers for the functions
DROP TRIGGER IF EXISTS trg_calculate_restaurant_rating ON reviews;
CREATE TRIGGER trg_calculate_restaurant_rating
    AFTER INSERT OR UPDATE
    ON reviews
    FOR EACH ROW
    EXECUTE FUNCTION calculate_restaurant_rating();

DROP TRIGGER IF EXISTS trg_auto_confirm_booking ON reservations;
CREATE TRIGGER trg_auto_confirm_booking
    BEFORE INSERT
    ON reservations
    FOR EACH ROW
    EXECUTE FUNCTION auto_confirm_booking();

DROP TRIGGER IF EXISTS trg_handle_booking_conflicts ON reservations;
CREATE TRIGGER trg_handle_booking_conflicts
    BEFORE INSERT OR UPDATE
    ON reservations
    FOR EACH ROW
    EXECUTE FUNCTION handle_booking_conflicts();

DROP TRIGGER IF EXISTS trg_send_notifications_reservations ON reservations;
CREATE TRIGGER trg_send_notifications_reservations
    AFTER INSERT OR UPDATE
    ON reservations
    FOR EACH ROW
    EXECUTE FUNCTION send_notifications();

DROP TRIGGER IF EXISTS trg_send_notifications_waitlist ON waitlist;
CREATE TRIGGER trg_send_notifications_waitlist
    AFTER INSERT OR UPDATE
    ON waitlist
    FOR EACH ROW
    EXECUTE FUNCTION send_notifications();

DROP TRIGGER IF EXISTS trg_audit_booking_changes ON reservations;
CREATE TRIGGER trg_audit_booking_changes
    AFTER INSERT OR UPDATE
    ON reservations
    FOR EACH ROW
    EXECUTE FUNCTION audit_booking_changes();
