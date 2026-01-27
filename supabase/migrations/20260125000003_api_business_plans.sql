-- 1. Insert API-related features into subscription_features
INSERT INTO public.subscription_features (name, description, category) 
VALUES 
('api_access', 'Access to external API for third-party integrations', 'advanced'),
('api_quota', 'Monthly API request limit', 'advanced')
ON CONFLICT (name) DO NOTHING;

-- 2. Link features to plans with specific limits
-- Let's define the quotas:
-- Basic: 100 req/mo (trial/testing)
-- Premium: 5,000 req/mo
-- Enterprise: 50,000 req/mo

DO $$ 
DECLARE 
    basic_plan_id UUID;
    premium_plan_id UUID;
    enterprise_plan_id UUID;
    api_access_id UUID;
    api_quota_id UUID;
BEGIN 
    -- Get plan IDs
    SELECT id INTO basic_plan_id FROM subscription_plans WHERE name = 'Basic' LIMIT 1;
    SELECT id INTO premium_plan_id FROM subscription_plans WHERE name = 'Premium' LIMIT 1;
    SELECT id INTO enterprise_plan_id FROM subscription_plans WHERE name = 'Enterprise' LIMIT 1;
    
    -- Get feature IDs
    SELECT id INTO api_access_id FROM subscription_features WHERE name = 'api_access' LIMIT 1;
    SELECT id INTO api_quota_id FROM subscription_features WHERE name = 'api_quota' LIMIT 1;

    -- Basic Plan: Low quota
    INSERT INTO plan_features (plan_id, feature_id, limit_value) 
    VALUES (basic_plan_id, api_access_id, 1), (basic_plan_id, api_quota_id, 100)
    ON CONFLICT (plan_id, feature_id) DO UPDATE SET limit_value = EXCLUDED.limit_value;

    -- Premium Plan: Mid quota
    INSERT INTO plan_features (plan_id, feature_id, limit_value) 
    VALUES (premium_plan_id, api_access_id, 1), (premium_plan_id, api_quota_id, 5000)
    ON CONFLICT (plan_id, feature_id) DO UPDATE SET limit_value = EXCLUDED.limit_value;

    -- Enterprise Plan: High quota
    INSERT INTO plan_features (plan_id, feature_id, limit_value) 
    VALUES (enterprise_plan_id, api_access_id, 1), (enterprise_plan_id, api_quota_id, 50000)
    ON CONFLICT (plan_id, feature_id) DO UPDATE SET limit_value = EXCLUDED.limit_value;

END $$;
