-- Fix signup: handle_new_user trigger hardcodes role_id = 7, but the live roles
-- table uses TEXT ids ('customer', 'admin', 'superadmin', ...). The FK violation
-- (user_roles_role_id_fkey) aborts the whole trigger, which rolls back the
-- auth.users insert → signup fails with:
--   insert or update on table "user_roles" violates foreign key constraint
--   "user_roles_role_id_fkey" — Key (role_id)=(7) is not present in table "roles".
--
-- Fix:
--   1. Resolve the 'customer' role id dynamically so the trigger works whether
--      roles.id is TEXT (live schema: name column) or BIGINT (repo schema: role
--      column with numeric ids 1-7).
--   2. Isolate each insert in its own exception block so a failure in one table
--      (e.g. a future schema drift) can never abort profile creation again.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role_id public.roles.id%TYPE;
BEGIN
  -- Resolve the 'customer' role id (schema-agnostic: roles.id may be TEXT or BIGINT)
  IF EXISTS (SELECT FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'roles' AND column_name = 'role') THEN
    SELECT id INTO v_role_id FROM public.roles WHERE lower(role) = 'customer' LIMIT 1;
  ELSIF EXISTS (SELECT FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = 'roles' AND column_name = 'name') THEN
    SELECT id INTO v_role_id FROM public.roles WHERE lower(name) = 'customer' LIMIT 1;
  END IF;

  -- A. Insert into profiles table
  BEGIN
    INSERT INTO public.profiles (id, first_name, last_name, email, avatar_url)
    VALUES (
      new.id,
      COALESCE(new.raw_user_meta_data->>'first_name', COALESCE(new.raw_user_meta_data->>'full_name', '')),
      COALESCE(new.raw_user_meta_data->>'last_name', ''),
      new.email,
      new.raw_user_meta_data->>'avatar_url'
    )
    ON CONFLICT (id) DO UPDATE SET
      first_name = COALESCE(EXCLUDED.first_name, profiles.first_name),
      last_name = COALESCE(EXCLUDED.last_name, profiles.last_name),
      email = COALESCE(EXCLUDED.email, profiles.email),
      avatar_url = COALESCE(EXCLUDED.avatar_url, profiles.avatar_url),
      updated_at = now();
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'handle_new_user: profile insert failed: %', SQLERRM;
  END;

  -- B. Assign default 'customer' role
  BEGIN
    INSERT INTO public.user_roles (user_id, role, role_id)
    VALUES (new.id, 'customer', v_role_id)
    ON CONFLICT (user_id, role) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'handle_new_user: user_roles insert failed: %', SQLERRM;
  END;

  -- C. Initialize loyalty points
  BEGIN
    INSERT INTO public.loyalty_points (user_id, points, tier)
    VALUES (new.id, 0, 'Bronze')
    ON CONFLICT (user_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'handle_new_user: loyalty_points insert failed: %', SQLERRM;
  END;

  -- D. Initialize notification preferences (only if table exists)
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'notification_preferences') THEN
    BEGIN
      INSERT INTO public.notification_preferences (user_id)
      VALUES (new.id)
      ON CONFLICT (user_id) DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'handle_new_user: notification_preferences insert failed: %', SQLERRM;
    END;
  END IF;

  RETURN new;
END;
$$;