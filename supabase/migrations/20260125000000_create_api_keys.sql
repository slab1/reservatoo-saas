-- Create API keys table for external API authentication
CREATE TABLE IF NOT EXISTS public.api_keys (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    name text NOT NULL,
    key_hash text NOT NULL UNIQUE,
    key_prefix text NOT NULL,
    scopes text[] DEFAULT '{read}',
    is_active boolean DEFAULT true,
    last_used_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    expires_at timestamp with time zone
);

-- Enable RLS
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

-- Policies for users to manage their own keys
CREATE POLICY "Users can manage their own API keys" 
ON public.api_keys 
FOR ALL 
TO authenticated 
USING (user_id = auth.uid());

-- Index for fast lookup
CREATE INDEX IF NOT EXISTS idx_api_keys_key_hash ON public.api_keys(key_hash);

-- Comment for documentation
COMMENT ON TABLE public.api_keys IS 'Stores API keys for external third-party access to the SaaS API.';
