DO $$
DECLARE
    r record;
BEGIN
    FOR r IN
        SELECT p.oid::regprocedure AS sig
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.proname IN ('get_available_roles','get_restaurant_location_details','find_available_time_slots','get_restaurant_customization_data','get_regional_features','get_regional_pricing')
    LOOP
        EXECUTE 'DROP FUNCTION ' || r.sig;
    END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.get_available_roles()
RETURNS TABLE(id text, role text)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = 'public'
AS $$
   SELECT id, name AS role FROM public.roles ORDER BY id;
$$;

GRANT EXECUTE ON FUNCTION public.get_available_roles() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_restaurant_location_details(location_id uuid)
RETURNS TABLE(
    id uuid,
    restaurant_id uuid,
    address jsonb,
    city text,
    state text,
    zip text,
    operating_hours jsonb,
    email text,
    phone text,
    created_at timestamptz,
    updated_at timestamptz,
    has_contact_access boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
    current_user_id uuid;
    user_role text;
    has_access boolean := false;
BEGIN
    current_user_id := auth.uid();
    IF current_user_id IS NOT NULL THEN
        SELECT role INTO user_role FROM user_roles WHERE user_id = current_user_id;
        IF user_role IN ('staff', 'manager', 'admin', 'superadmin') OR
           EXISTS (
               SELECT 1 FROM restaurants r
               WHERE r.id = (SELECT rl2.restaurant_id FROM restaurant_locations rl2 WHERE rl2.id = location_id)
               AND r.admin_id = current_user_id
           ) THEN
            has_access := true;
        END IF;
    END IF;
    RETURN QUERY
    SELECT
        rl.id,
        rl.restaurant_id,
        rl.address,
        rl.city,
        rl.state,
        COALESCE(rl.zip, rl.zip_code),
        rl.operating_hours,
        CASE WHEN has_access THEN rl.email ELSE NULL END AS email,
        CASE WHEN has_access THEN COALESCE(rl.phone, rl.phone_number) ELSE NULL END AS phone,
        rl.created_at,
        rl.updated_at,
        has_access
    FROM restaurant_locations rl
    WHERE rl.id = location_id AND rl.deleted_at IS NULL;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_restaurant_location_details(uuid) TO anon, authenticated, service_role;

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
    opening_time TIME := '11:00';
    closing_time TIME := '22:00';
    interval_minutes INTEGER := 30;
    seating_duration INTEGER := 90;
BEGIN
    RETURN QUERY
    WITH RECURSIVE slots AS (
        SELECT opening_time AS slot_time
        UNION ALL
        SELECT slot_time + (interval_minutes * INTERVAL '1 minute')
        FROM slots
        WHERE slot_time + (interval_minutes * INTERVAL '1 minute') <= closing_time - seating_duration * INTERVAL '1 minute'
    )
    SELECT
        s.slot_time,
        jsonb_agg(
            jsonb_build_object(
                'table_id', t.table_id,
                'capacity', t.capacity
            )
        ) AS available_tables
    FROM slots s
    CROSS JOIN LATERAL check_table_availability(restaurant_id, search_date, s.slot_time, party_size) t
    GROUP BY s.slot_time
    HAVING COUNT(*) > 0
    ORDER BY s.slot_time;
END;
$$;

GRANT EXECUTE ON FUNCTION public.find_available_time_slots(uuid, date, integer) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_restaurant_customization_data(p_restaurant_id uuid)
RETURNS TABLE(
    id uuid,
    restaurant_id uuid,
    theme jsonb,
    created_at timestamptz,
    updated_at timestamptz
)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
    SELECT id, restaurant_id, theme, created_at, updated_at
    FROM restaurant_appearance_settings
    WHERE restaurant_id = p_restaurant_id;
$$;

GRANT EXECUTE ON FUNCTION public.get_restaurant_customization_data(uuid) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_regional_features(p_country_code text DEFAULT NULL)
RETURNS TABLE(
    id uuid,
    plan_id uuid,
    feature_key text,
    feature_name text,
    feature_description text,
    is_available boolean,
    country_code text,
    regional_restriction text,
    tenant_id uuid
)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
    SELECT id, plan_id, feature_key, feature_name, feature_description, is_available, country_code, regional_restriction, tenant_id
    FROM regional_plan_features
    WHERE (p_country_code IS NULL OR country_code = p_country_code)
    ORDER BY plan_id, feature_key;
$$;

GRANT EXECUTE ON FUNCTION public.get_regional_features(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_regional_pricing(p_country_code text DEFAULT NULL)
RETURNS TABLE(
    id uuid,
    plan_id uuid,
    country_code text,
    currency_code text,
    price_monthly numeric,
    price_yearly numeric,
    is_active boolean,
    effective_date date,
    expiry_date date,
    pricing_strategy text,
    purchasing_power_parity numeric,
    tenant_id uuid
)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
    SELECT id, plan_id, country_code, currency_code, price_monthly, price_yearly, is_active, effective_date, expiry_date, pricing_strategy, purchasing_power_parity, tenant_id
    FROM regional_plan_pricing
    WHERE (p_country_code IS NULL OR country_code = p_country_code)
    ORDER BY plan_id, country_code;
$$;

GRANT EXECUTE ON FUNCTION public.get_regional_pricing(text) TO anon, authenticated, service_role;