
-- Migration to create system_settings table for platform-wide configuration
-- This allows admins to manage global settings like maintenance mode, registration, etc.

-- 1. Create the table
CREATE TABLE IF NOT EXISTS public.system_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT now(),
    updated_by UUID REFERENCES auth.users(id)
);

-- 2. Enable RLS
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- 3. Create Policies
-- Everyone (authenticated) can view settings (needed for frontend to know maintenance mode etc.)
CREATE POLICY "Anyone can view system settings" ON public.system_settings
    FOR SELECT TO authenticated
    USING (true);

-- Only superadmins and system_admins can manage settings
CREATE POLICY "Admins can manage system settings" ON public.system_settings
    FOR ALL TO authenticated
    USING (public.has_role_group(auth.uid(), 'admin'))
    WITH CHECK (public.has_role_group(auth.uid(), 'admin'));

-- 4. Initial Seed Data
INSERT INTO public.system_settings (key, value, description)
VALUES 
    ('site_config', '{
        "siteName": "Reservatoo",
        "supportEmail": "support@reservatoo.com",
        "maintenanceMode": false,
        "allowRegistration": true
    }'::jsonb, 'Global site configuration'),
    ('notification_config', '{
        "emailNotifications": true,
        "smsNotifications": true,
        "pushNotifications": true
    }'::jsonb, 'Global notification settings'),
    ('security_config', '{
        "maxUploadSize": 10,
        "retentionPeriod": 90,
        "passwordPolicy": {
            "minLength": 8,
            "requireSpecial": true,
            "requireNumbers": true
        }
    }'::jsonb, 'Platform security and data retention settings')
ON CONFLICT (key) DO NOTHING;

-- 5. Add trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_system_settings_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    NEW.updated_by = auth.uid();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER update_system_settings_modtime
    BEFORE UPDATE ON public.system_settings
    FOR EACH ROW EXECUTE FUNCTION public.update_system_settings_timestamp();

-- 6. Add comment for documentation
COMMENT ON TABLE public.system_settings IS 'Platform-wide configuration and settings managed by administrators';
