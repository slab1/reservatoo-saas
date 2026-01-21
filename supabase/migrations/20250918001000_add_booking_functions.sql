-- Function: check_table_availability(restaurant_id, table_id, reservation_date, reservation_time, duration)
CREATE OR REPLACE FUNCTION public.check_table_availability(
  p_restaurant_id UUID,
  p_table_id UUID,
  p_reservation_date DATE,
  p_reservation_time TIME,
  p_duration INTERVAL
) RETURNS BOOLEAN AS $$
DECLARE
  overlap_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO overlap_count
  FROM public.reservations
  WHERE table_id = p_table_id
    AND restaurant_id = p_restaurant_id
    AND status IN ('confirmed', 'seated')
    AND (
      (reservation_date = p_reservation_date)
      AND (
        (reservation_time, reservation_time + COALESCE(estimated_duration, interval '90 minutes')) OVERLAPS
        (p_reservation_time, p_reservation_time + p_duration)
      )
    );
  RETURN overlap_count = 0;
END;
$$ LANGUAGE plpgsql;

-- Function: calculate_restaurant_rating(restaurant_id)
CREATE OR REPLACE FUNCTION public.calculate_restaurant_rating(
  p_restaurant_id UUID
) RETURNS NUMERIC AS $$
DECLARE
  avg_rating NUMERIC;
BEGIN
  SELECT AVG(rating) INTO avg_rating
  FROM public.reviews
  WHERE restaurant_id = p_restaurant_id;
  RETURN avg_rating;
END;
$$ LANGUAGE plpgsql;

-- Function: find_available_time_slots(restaurant_id, party_size, date)
CREATE OR REPLACE FUNCTION public.find_available_time_slots(
  p_restaurant_id UUID,
  p_party_size INTEGER,
  p_date DATE
) RETURNS TABLE(time_slot TIME) AS $$
BEGIN
  RETURN QUERY
  SELECT ts.start_time
  FROM public.time_slots ts
  WHERE ts.restaurant_id = p_restaurant_id
    AND ts.day_of_week = EXTRACT(DOW FROM p_date)
    AND ts.capacity >= p_party_size;
END;
$$ LANGUAGE plpgsql;
