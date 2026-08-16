CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role_id public.roles.id%TYPE;
BEGIN
  IF EXISTS (SELECT FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'roles' AND column_name = 'role') THEN
    SELECT id INTO v_role_id FROM public.roles WHERE lower(role) = 'customer' LIMIT 1;
  ELSIF EXISTS (SELECT FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = 'roles' AND column_name = 'name') THEN
    SELECT id INTO v_role_id FROM public.roles WHERE lower(name) = 'customer' LIMIT 1;
  END IF;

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

  BEGIN
    INSERT INTO public.user_roles (user_id, role, role_id)
    VALUES (new.id, 'customer', v_role_id)
    ON CONFLICT (user_id, role) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'handle_new_user: user_roles insert failed: %', SQLERRM;
  END;

  BEGIN
    INSERT INTO public.loyalty_points (user_id, points, tier)
    VALUES (new.id, 0, 'Bronze')
    ON CONFLICT (user_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'handle_new_user: loyalty_points insert failed: %', SQLERRM;
  END;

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
