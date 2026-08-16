-- Grant EXECUTE on get_restaurant_settings to anon/authenticated/service_role.
-- The function exists live with param `rid` (text) but anon lacked EXECUTE
-- (42501 "permission denied for function get_restaurant_settings").
-- Signature-agnostic: grants every overload by name.

DO $$
DECLARE
    r record;
BEGIN
    FOR r IN
        SELECT p.oid::regprocedure AS sig
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public' AND p.proname = 'get_restaurant_settings'
    LOOP
        EXECUTE 'GRANT EXECUTE ON FUNCTION ' || r.sig || ' TO anon, authenticated, service_role';
    END LOOP;
END $$;