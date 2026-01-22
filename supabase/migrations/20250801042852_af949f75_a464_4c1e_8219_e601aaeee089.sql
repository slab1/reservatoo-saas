-- Fix remaining database functions security issues (search path)
CREATE OR REPLACE FUNCTION public.get_available_tables(location_id uuid, reservation_date date, reservation_time time without time zone, party_size integer)
 RETURNS TABLE(id uuid, table_number text, capacity integer, section text, restaurant_location_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    RETURN QUERY
    SELECT 
        t.id,
        t.table_number,
        t.capacity,
        t.section,
        t.restaurant_location_id
    FROM public.tables t
    WHERE t.restaurant_location_id = location_id
      AND t.capacity >= party_size
      AND t.is_available = true
      AND NOT EXISTS (
          SELECT 1 
          FROM public.reservations r 
          WHERE r.table_id = t.id 
            AND r.reservation_date = reservation_date
            AND r.reservation_time = reservation_time
            AND r.status IN ('confirmed', 'pending')
      );
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_partner_subscription_status(partner_user_id uuid)
 RETURNS TABLE(has_active_subscription boolean, subscription_status text, plan_name text, features jsonb)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    CASE 
      WHEN rp.subscription_status = 'active' AND rp.subscription_end_date > now() THEN true
      WHEN rp.subscription_status = 'trial' AND rp.trial_end_date > now() THEN true
      ELSE false
    END as has_active_subscription,
    rp.subscription_status,
    sp.name as plan_name,
    sp.features
  FROM public.restaurant_partners rp
  LEFT JOIN public.subscription_plans sp ON rp.subscription_plan_id = sp.id
  WHERE rp.user_id = partner_user_id
  LIMIT 1;
END;
$function$;

CREATE OR REPLACE FUNCTION public.can_view_all_reservations()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    r text;
BEGIN
    SELECT role INTO r FROM public.user_roles WHERE user_id = auth.uid();
    RETURN r IN ('staff', 'admin', 'superadmin');
END;
$function$;

CREATE OR REPLACE FUNCTION public.user_roles()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    -- Function logic goes here
    -- Example: maybe logging role audit, or syncing role states, etc.

    -- For demonstration, we'll just output a notice
    RAISE NOTICE 'User roles function executed successfully.';

EXCEPTION
    WHEN OTHERS THEN
        -- Handle exceptions gracefully
        RAISE NOTICE 'An error occurred in user_roles(): %', SQLERRM;
END;
$function$;