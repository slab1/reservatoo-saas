-- Add security columns to api_keys
ALTER TABLE public.api_keys 
ADD COLUMN IF NOT EXISTS expires_at timestamptz,
ADD COLUMN IF NOT EXISTS allowed_ips text[]; -- Array of CIDR or IP strings

-- Update the creation function to handle business plans and quotas
CREATE OR REPLACE FUNCTION public.create_api_key(
    key_name text,
    quota_limit integer DEFAULT NULL, -- If NULL, we'll fetch from plan
    expiry_date timestamptz DEFAULT NULL
)
RETURNS TABLE (
    id uuid,
    prefix text,
    secret text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $func$
DECLARE
    new_id uuid;
    raw_key text;
    key_prefix text;
    key_secret text;
    hashed_key text;
    final_quota integer;
    user_plan_id uuid;
    plan_quota integer;
BEGIN
    -- 1. Determine Quota from Business Plan if not provided
    IF quota_limit IS NULL THEN
        -- Get user's plan
        SELECT subscription_plan_id INTO user_plan_id 
        FROM public.restaurant_partners 
        WHERE user_id = auth.uid() 
        LIMIT 1;

        -- Get quota limit from plan_features
        SELECT limit_value INTO plan_quota
        FROM public.plan_features pf
        JOIN public.subscription_features sf ON sf.id = pf.feature_id
        WHERE pf.plan_id = user_plan_id 
        AND sf.name = 'api_quota'
        LIMIT 1;

        final_quota := COALESCE(plan_quota, 100); -- Default to 100 if no plan/feature found
    ELSE
        final_quota := quota_limit;
    END IF;

    -- 2. Generate a new key
    raw_key := encode(gen_random_bytes(32), 'hex');
    key_prefix := 'rt_' || left(raw_key, 8);
    key_secret := substring(raw_key, 9);
    
    -- 3. Hash it
    hashed_key := encode(digest(key_prefix || key_secret, 'sha256'), 'hex');
    
    -- 4. Insert
    INSERT INTO public.api_keys (
        user_id,
        name,
        key_prefix,
        key_hash,
        monthly_quota,
        expires_at,
        is_active
    ) VALUES (
        auth.uid(),
        key_name,
        key_prefix,
        hashed_key,
        final_quota,
        expiry_date,
        true
    ) RETURNING public.api_keys.id INTO new_id;
    
    RETURN QUERY SELECT new_id, key_prefix, key_secret;
END;
$func$;

-- Harden RLS for api_keys: Only the owner or an admin can see their keys
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own API keys" ON public.api_keys;
CREATE POLICY "Users can manage their own API keys"
ON public.api_keys
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all API keys" ON public.api_keys;
CREATE POLICY "Admins can view all API keys"
ON public.api_keys
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role IN ('superadmin', 'system_admin')
  )
);

-- Harden RLS for api_usage_logs
ALTER TABLE public.api_usage_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own API usage" ON public.api_usage_logs;
CREATE POLICY "Users can view their own API usage"
ON public.api_usage_logs
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all API usage" ON public.api_usage_logs;
CREATE POLICY "Admins can view all API usage"
ON public.api_usage_logs
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role IN ('superadmin', 'system_admin')
  )
);
