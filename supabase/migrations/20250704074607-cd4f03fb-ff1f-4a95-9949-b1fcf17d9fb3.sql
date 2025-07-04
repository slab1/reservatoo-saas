
-- Create subscription plans table
CREATE TABLE public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price_monthly DECIMAL(10,2) NOT NULL,
  price_yearly DECIMAL(10,2),
  features JSONB DEFAULT '[]'::jsonb,
  max_locations INTEGER,
  max_staff INTEGER,
  analytics_level TEXT DEFAULT 'basic',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create restaurant partners table
CREATE TABLE public.restaurant_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  business_email TEXT NOT NULL,
  business_phone TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  subscription_plan_id UUID REFERENCES subscription_plans(id),
  subscription_status TEXT DEFAULT 'trial',
  subscription_start_date TIMESTAMPTZ,
  subscription_end_date TIMESTAMPTZ,
  trial_end_date TIMESTAMPTZ,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  business_license TEXT,
  tax_id TEXT,
  address JSONB,
  onboarding_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create partner restaurants table (many-to-many relationship)
CREATE TABLE public.partner_restaurants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID REFERENCES restaurant_partners(id) ON DELETE CASCADE,
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(partner_id, restaurant_id)
);

-- Create subscription features table for flexible feature management
CREATE TABLE public.subscription_features (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  category TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create plan features junction table
CREATE TABLE public.plan_features (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID REFERENCES subscription_plans(id) ON DELETE CASCADE,
  feature_id UUID REFERENCES subscription_features(id) ON DELETE CASCADE,
  limit_value INTEGER,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(plan_id, feature_id)
);

-- Create subscription transactions table
CREATE TABLE public.subscription_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID REFERENCES restaurant_partners(id) ON DELETE CASCADE,
  stripe_payment_intent_id TEXT,
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'usd',
  status TEXT NOT NULL,
  transaction_type TEXT NOT NULL, -- 'subscription', 'setup', 'upgrade', 'refund'
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for subscription_plans
CREATE POLICY "Anyone can view active subscription plans" ON subscription_plans
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage subscription plans" ON subscription_plans
  FOR ALL USING (get_user_role(auth.uid()) = ANY(ARRAY['admin', 'superadmin']));

-- RLS Policies for restaurant_partners
CREATE POLICY "Partners can view own data" ON restaurant_partners
  FOR SELECT USING (user_id = auth.uid() OR get_user_role(auth.uid()) = ANY(ARRAY['admin', 'superadmin']));

CREATE POLICY "Partners can insert own data" ON restaurant_partners
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Partners can update own data" ON restaurant_partners
  FOR UPDATE USING (user_id = auth.uid() OR get_user_role(auth.uid()) = ANY(ARRAY['admin', 'superadmin']));

CREATE POLICY "Admins can manage all partners" ON restaurant_partners
  FOR ALL USING (get_user_role(auth.uid()) = ANY(ARRAY['admin', 'superadmin']));

-- RLS Policies for partner_restaurants
CREATE POLICY "Partners can manage own restaurant links" ON partner_restaurants
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM restaurant_partners 
      WHERE restaurant_partners.id = partner_restaurants.partner_id 
      AND restaurant_partners.user_id = auth.uid()
    ) OR get_user_role(auth.uid()) = ANY(ARRAY['admin', 'superadmin'])
  );

-- RLS Policies for subscription_features
CREATE POLICY "Anyone can view active features" ON subscription_features
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage features" ON subscription_features
  FOR ALL USING (get_user_role(auth.uid()) = ANY(ARRAY['admin', 'superadmin']));

-- RLS Policies for plan_features
CREATE POLICY "Anyone can view plan features" ON plan_features
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage plan features" ON plan_features
  FOR ALL USING (get_user_role(auth.uid()) = ANY(ARRAY['admin', 'superadmin']));

-- RLS Policies for subscription_transactions
CREATE POLICY "Partners can view own transactions" ON subscription_transactions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM restaurant_partners 
      WHERE restaurant_partners.id = subscription_transactions.partner_id 
      AND restaurant_partners.user_id = auth.uid()
    ) OR get_user_role(auth.uid()) = ANY(ARRAY['admin', 'superadmin'])
  );

CREATE POLICY "System can manage transactions" ON subscription_transactions
  FOR ALL USING (get_user_role(auth.uid()) = ANY(ARRAY['admin', 'superadmin', 'system']));

-- Insert default subscription plans
INSERT INTO subscription_plans (name, description, price_monthly, price_yearly, features, max_locations, max_staff, analytics_level) VALUES
('Basic', 'Perfect for small restaurants getting started', 99.00, 990.00, 
 '["Online ordering", "Basic analytics", "Menu management", "Customer support"]'::jsonb, 
 1, 10, 'basic'),
('Premium', 'Ideal for growing restaurant businesses', 299.00, 2990.00, 
 '["Online ordering", "Advanced analytics", "Menu management", "Inventory tracking", "Staff management", "Marketing tools", "Priority support"]'::jsonb, 
 3, 50, 'advanced'),
('Enterprise', 'Complete solution for restaurant chains', 999.00, 9990.00, 
 '["Online ordering", "Enterprise analytics", "Menu management", "Inventory tracking", "Staff management", "Marketing tools", "Multi-location management", "API access", "Dedicated support"]'::jsonb, 
 999, 999, 'enterprise');

-- Insert default subscription features
INSERT INTO subscription_features (name, description, category) VALUES
('online_ordering', 'Online ordering system', 'core'),
('menu_management', 'Menu item and pricing management', 'core'),
('basic_analytics', 'Basic sales and customer analytics', 'analytics'),
('advanced_analytics', 'Advanced business intelligence', 'analytics'),
('enterprise_analytics', 'Enterprise-level reporting and insights', 'analytics'),
('inventory_tracking', 'Real-time inventory management', 'operations'),
('staff_management', 'Employee scheduling and management', 'operations'),
('marketing_tools', 'Email marketing and promotions', 'marketing'),
('multi_location', 'Multi-location management', 'enterprise'),
('api_access', 'REST API access for integrations', 'enterprise'),
('priority_support', 'Priority customer support', 'support'),
('dedicated_support', 'Dedicated account manager', 'support');

-- Create function to check partner subscription status
CREATE OR REPLACE FUNCTION public.get_partner_subscription_status(partner_user_id UUID)
RETURNS TABLE (
  has_active_subscription BOOLEAN,
  subscription_status TEXT,
  plan_name TEXT,
  features JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    CASE 
      WHEN rp.subscription_status = 'active' AND rp.subscription_end_date > now() THEN true
      WHEN rp.subscription_status = 'trial' AND rp.trial_end_date > now() THEN true
      ELSE false
    END as has_active_subscription,
    rp.subscription_status,
    sp.name as plan_name,
    sp.features
  FROM restaurant_partners rp
  LEFT JOIN subscription_plans sp ON rp.subscription_plan_id = sp.id
  WHERE rp.user_id = partner_user_id
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
