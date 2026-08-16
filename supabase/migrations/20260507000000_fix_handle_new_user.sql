-- Fix sign up: Recreate handle_new_user function that was dropped but never recreated
-- The initial schema migration dropped the function at line 7855 but the CREATE FUNCTION
-- body was never included between the DROP and the trigger creation at line 7860.
-- This caused sign ups to fail silently — no profile, role, loyalty points, or
-- notification preferences were created for new users.

-- 1. Drop any existing broken trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 2. Recreate the handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- A. Insert into profiles table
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

  -- B. Assign default 'customer' role
  INSERT INTO public.user_roles (user_id, role, role_id)
  VALUES (new.id, 'customer', 7)
  ON CONFLICT (user_id, role) DO NOTHING;

  -- C. Initialize loyalty points
  INSERT INTO public.loyalty_points (user_id, points, tier)
  VALUES (new.id, 0, 'Bronze')
  ON CONFLICT (user_id) DO NOTHING;

  -- D. Initialize notification preferences (only if table exists)
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'notification_preferences') THEN
    INSERT INTO public.notification_preferences (user_id)
    VALUES (new.id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN new;
END;
$$;

-- 3. Recreate the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
