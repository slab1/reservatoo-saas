DO $$
DECLARE
  trg RECORD;
BEGIN
  FOR trg IN SELECT tgname FROM pg_trigger
             WHERE NOT tgisinternal AND tgrelid = 'public.user_roles'::regclass
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.user_roles', trg.tgname);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.audit_role_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.role IS DISTINCT FROM NEW.role THEN
    INSERT INTO public.role_change_audit (user_id, old_role, new_role, changed_by, reason)
    VALUES (NEW.user_id, OLD.role, NEW.role, auth.uid(), 'Role updated via application');
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO public.role_change_audit (user_id, old_role, new_role, changed_by, reason)
    VALUES (NEW.user_id, NULL, NEW.role, auth.uid(), 'Initial role assignment');
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS role_audit_trigger ON public.user_roles;
CREATE TRIGGER role_audit_trigger
  AFTER INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_role_changes();