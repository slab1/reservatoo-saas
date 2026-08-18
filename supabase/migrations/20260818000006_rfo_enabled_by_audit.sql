-- 20260818000006_rfo_enabled_by_audit.sql
-- Audit gap (found 2026-08-18): restaurant_feature_overrides.enabled_by was
-- always NULL — the client upsert never sends it and the column has no default,
-- so there is no audit trail of WHO forced a feature on/off for a restaurant.
-- (RLS already limits writers to is_platform_admin(); this adds accountability.)
--
-- Fix: BEFORE INSERT OR UPDATE trigger stamps enabled_by with the acting
-- authenticated user via auth.uid(). Guarded so that anonymous and
-- service-role writes (no real user sub) set NULL instead of violating the
-- FK to auth.users(id) (ON DELETE SET NULL).

CREATE OR REPLACE FUNCTION public.set_rfo_enabled_by()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_setting('request.jwt.role', true) = 'authenticated' THEN
    NEW.enabled_by := auth.uid();
  ELSE
    NEW.enabled_by := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_rfo_enabled_by ON public.restaurant_feature_overrides;
CREATE TRIGGER trg_rfo_enabled_by
BEFORE INSERT OR UPDATE ON public.restaurant_feature_overrides
FOR EACH ROW EXECUTE FUNCTION public.set_rfo_enabled_by();

-- Keep search_path pinned convention (already EFI for trigger fns check).
ALTER FUNCTION public.set_rfo_enabled_by() SET search_path TO 'public';