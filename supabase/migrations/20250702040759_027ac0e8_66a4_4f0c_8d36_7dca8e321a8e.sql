
-- Create marketing campaigns table
CREATE TABLE public.marketing_campaigns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  campaign_type TEXT NOT NULL CHECK (campaign_type IN ('email', 'social', 'promotion', 'event')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'completed')),
  start_date TIMESTAMP WITH TIME ZONE NOT NULL,
  end_date TIMESTAMP WITH TIME ZONE NOT NULL,
  target_audience TEXT,
  budget NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create promotions table
CREATE TABLE public.promotions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed_amount')),
  discount_value NUMERIC NOT NULL,
  min_order_value NUMERIC DEFAULT 0,
  max_discount_amount NUMERIC,
  usage_limit INTEGER,
  usage_count INTEGER DEFAULT 0,
  start_date TIMESTAMP WITH TIME ZONE NOT NULL,
  end_date TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'expired')),
  promo_code TEXT UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create marketing subscribers table
CREATE TABLE public.marketing_subscribers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT,
  phone TEXT,
  subscribed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  unsubscribed_at TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed')),
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(restaurant_id, email)
);

-- Enable Row Level Security
ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_subscribers ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for marketing_campaigns
CREATE POLICY "Restaurant owners can manage their campaigns" 
  ON public.marketing_campaigns 
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM restaurants 
      WHERE restaurants.id = marketing_campaigns.restaurant_id 
      AND restaurants.admin_id = auth.uid()
    ) OR
    get_user_role(auth.uid()) = ANY (ARRAY['admin'::text, 'superadmin'::text])
  );

-- Create RLS policies for promotions
CREATE POLICY "Restaurant owners can manage their promotions" 
  ON public.promotions 
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM restaurants 
      WHERE restaurants.id = promotions.restaurant_id 
      AND restaurants.admin_id = auth.uid()
    ) OR
    get_user_role(auth.uid()) = ANY (ARRAY['admin'::text, 'superadmin'::text])
  );

CREATE POLICY "Anyone can view active promotions" 
  ON public.promotions 
  FOR SELECT
  USING (status = 'active');

-- Create RLS policies for marketing_subscribers
CREATE POLICY "Restaurant owners can manage their subscribers" 
  ON public.marketing_subscribers 
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM restaurants 
      WHERE restaurants.id = marketing_subscribers.restaurant_id 
      AND restaurants.admin_id = auth.uid()
    ) OR
    get_user_role(auth.uid()) = ANY (ARRAY['admin'::text, 'superadmin'::text])
  );

CREATE POLICY "Anyone can subscribe" 
  ON public.marketing_subscribers 
  FOR INSERT
  WITH CHECK (true);
