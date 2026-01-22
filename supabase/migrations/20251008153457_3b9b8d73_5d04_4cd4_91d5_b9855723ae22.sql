-- Fix infinite recursion in profiles table RLS policies
-- Drop all existing profiles policies that may cause recursion
DROP POLICY IF EXISTS "Admins can manage all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can read their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_delete" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;

-- Create simple, non-recursive RLS policies for profiles
-- Users can view their own profile
CREATE POLICY "profiles_users_select_own" ON public.profiles
FOR SELECT
USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "profiles_users_update_own" ON public.profiles
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Admins can view all profiles (using security definer function)
CREATE POLICY "profiles_admins_select_all" ON public.profiles
FOR SELECT
USING (has_role_group(auth.uid(), 'admin'));

-- Admins can update all profiles (using security definer function)
CREATE POLICY "profiles_admins_update_all" ON public.profiles
FOR UPDATE
USING (has_role_group(auth.uid(), 'admin'));

-- Admins can delete profiles (using security definer function)
CREATE POLICY "profiles_admins_delete" ON public.profiles
FOR DELETE
USING (has_role_group(auth.uid(), 'admin'));

-- System can insert profiles (for new user registration)
CREATE POLICY "profiles_system_insert" ON public.profiles
FOR INSERT
WITH CHECK (auth.uid() = id);