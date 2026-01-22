-- Add missing columns to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS address text,
ADD COLUMN IF NOT EXISTS avatar_url text;

COMMENT ON COLUMN public.profiles.address IS 'User physical address';
COMMENT ON COLUMN public.profiles.avatar_url IS 'URL to user avatar image';