-- Migration: Fix Auth Profile Flow
-- Description: Consolidates all new user initialization logic into a single function and trigger.
-- This ensures that every new user gets a profile, default role, loyalty points, and notification preferences.

-- 1. Drop existing triggers and functions to avoid conflicts
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.create_default_notification_preferences() CASCADE;

-- 2. Create the consolidated handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- A. Insert into profiles table
  -- We use metadata from auth.users (Supabase Auth)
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
  -- Using user_id as standardized in recent migrations and frontend
  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, 'customer')
  ON CONFLICT (user_id) DO NOTHING;
  
  -- C. Initialize loyalty points
  INSERT INTO public.loyalty_points (customer_id, points, tier)
  VALUES (new.id, 0, 'Bronze')
  ON CONFLICT (customer_id) DO NOTHING;

  -- D. Initialize notification preferences
  INSERT INTO public.notification_preferences (customer_id)
  VALUES (new.id)
  ON CONFLICT (customer_id) DO NOTHING;
  
  RETURN new;
END;
$$;

-- 3. Create the single trigger on auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Ensure existing users have all necessary records
-- This is a one-time fix for users who signed up while the triggers were broken
DO $$
DECLARE
  user_record RECORD;
BEGIN
  FOR user_record IN SELECT id, email, raw_user_meta_data FROM auth.users LOOP
    -- Re-run the profile creation logic for each user
    INSERT INTO public.profiles (id, first_name, last_name, email, avatar_url)
    VALUES (
      user_record.id,
      COALESCE(user_record.raw_user_meta_data->>'first_name', COALESCE(user_record.raw_user_meta_data->>'full_name', '')),
      COALESCE(user_record.raw_user_meta_data->>'last_name', ''),
      user_record.email,
      user_record.raw_user_meta_data->>'avatar_url'
    )
    ON CONFLICT (id) DO UPDATE SET
      updated_at = now();

    INSERT INTO public.user_roles (user_id, role)
    VALUES (user_record.id, 'customer')
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.loyalty_points (customer_id, points, tier)
    VALUES (user_record.id, 0, 'Bronze')
    ON CONFLICT (customer_id) DO NOTHING;

    INSERT INTO public.notification_preferences (customer_id)
    VALUES (user_record.id)
    ON CONFLICT (customer_id) DO NOTHING;
  END LOOP;
END;
$$;
