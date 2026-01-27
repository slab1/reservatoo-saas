-- Add missing request_count column to api_keys table
ALTER TABLE public.api_keys 
ADD COLUMN IF NOT EXISTS request_count integer DEFAULT 0;

-- Ensure monthly_quota has a default value if not set
ALTER TABLE public.api_keys
ALTER COLUMN monthly_quota SET DEFAULT 1000;

-- Update existing rows to have a default quota if they are NULL
UPDATE public.api_keys SET monthly_quota = 1000 WHERE monthly_quota IS NULL;
