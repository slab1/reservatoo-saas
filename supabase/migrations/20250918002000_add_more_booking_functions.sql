-- Function: auto_confirm_booking(booking_id)
CREATE OR REPLACE FUNCTION public.auto_confirm_booking(p_booking_id UUID) RETURNS VOID AS $$
BEGIN
  UPDATE public.reservations
  SET status = 'confirmed', updated_at = now()
  WHERE id = p_booking_id
    AND status = 'pending'
    AND (
      SELECT COALESCE(rs.auto_confirm_limit, 0)
      FROM public.restaurant_settings rs
      WHERE rs.restaurant_id = reservations.restaurant_id
    ) > 0;
END;
$$ LANGUAGE plpgsql;

-- Function: handle_booking_conflicts(booking_id)
CREATE OR REPLACE FUNCTION public.handle_booking_conflicts(p_booking_id UUID) RETURNS VOID AS $$
DECLARE
  b RECORD;
BEGIN
  SELECT * INTO b FROM public.reservations WHERE id = p_booking_id;
  -- Example: cancel overlapping reservations for the same table
  UPDATE public.reservations
  SET status = 'cancelled', cancellation_reason = 'Conflict with another booking', updated_at = now()
  WHERE table_id = b.table_id
    AND reservation_date = b.reservation_date
    AND status = 'pending'
    AND id <> p_booking_id
    AND (
      (reservation_time, reservation_time + COALESCE(estimated_duration, interval '90 minutes')) OVERLAPS
      (b.reservation_time, b.reservation_time + COALESCE(b.estimated_duration, interval '90 minutes'))
    );
END;
$$ LANGUAGE plpgsql;

-- Function: manage_waitlist(restaurant_id)
CREATE OR REPLACE FUNCTION public.manage_waitlist(p_restaurant_id UUID) RETURNS VOID AS $$
BEGIN
  -- Example: mark the next waiting entry as 'seated' if a table becomes available
  UPDATE public.waitlist
  SET status = 'seated', seated_time = now()
  WHERE id = (
    SELECT id FROM public.waitlist
    WHERE restaurant_id = p_restaurant_id AND status = 'waiting'
    ORDER BY join_time ASC
    LIMIT 1
  );
END;
$$ LANGUAGE plpgsql;

-- Function: send_notifications(user_id, type, title, message, data)
CREATE OR REPLACE FUNCTION public.send_notifications(
  p_user_id UUID,
  p_type TEXT,
  p_title TEXT,
  p_message TEXT,
  p_data JSONB
) RETURNS VOID AS $$
BEGIN
  INSERT INTO public.notifications(user_id, type, title, message, data, read, created_at)
  VALUES (p_user_id, p_type, p_title, p_message, p_data, false, now());
END;
$$ LANGUAGE plpgsql;

-- Function: audit_booking_changes(booking_id, changed_by, change_type, old_data, new_data)
CREATE OR REPLACE FUNCTION public.audit_booking_changes(
  p_booking_id UUID,
  p_changed_by UUID,
  p_change_type TEXT,
  p_old_data JSONB,
  p_new_data JSONB
) RETURNS VOID AS $$
BEGIN
  INSERT INTO public.booking_audit_log(booking_id, changed_by, change_type, old_data, new_data, changed_at)
  VALUES (p_booking_id, p_changed_by, p_change_type, p_old_data, p_new_data, now());
END;
$$ LANGUAGE plpgsql;
