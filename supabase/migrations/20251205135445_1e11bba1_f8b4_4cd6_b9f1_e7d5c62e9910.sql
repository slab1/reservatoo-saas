-- Create marketing_campaigns table
CREATE TABLE IF NOT EXISTS public.marketing_campaigns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  campaign_type TEXT NOT NULL DEFAULT 'email',
  status TEXT NOT NULL DEFAULT 'draft',
  start_date TIMESTAMP WITH TIME ZONE,
  end_date TIMESTAMP WITH TIME ZONE,
  target_audience JSONB DEFAULT '{}',
  content JSONB DEFAULT '{}',
  metrics JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create promotions table
CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL DEFAULT 'percentage',
  discount_value NUMERIC NOT NULL DEFAULT 0,
  code TEXT UNIQUE,
  start_date TIMESTAMP WITH TIME ZONE,
  end_date TIMESTAMP WITH TIME ZONE,
  max_uses INTEGER,
  current_uses INTEGER DEFAULT 0,
  min_order_amount NUMERIC,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create marketing_subscribers table
CREATE TABLE IF NOT EXISTS public.marketing_subscribers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT,
  subscribed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  unsubscribed_at TIMESTAMP WITH TIME ZONE,
  preferences JSONB DEFAULT '{}',
  source TEXT DEFAULT 'website',
  is_active BOOLEAN DEFAULT true
);

-- Create error_logs table
CREATE TABLE IF NOT EXISTS public.error_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  error_type TEXT NOT NULL,
  message TEXT NOT NULL,
  stack_trace TEXT,
  user_id UUID,
  context JSONB DEFAULT '{}',
  severity TEXT DEFAULT 'error',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create review_likes table
CREATE TABLE IF NOT EXISTS public.review_likes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  review_id UUID REFERENCES public.reviews(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(review_id, user_id)
);

-- Create review_reports table
CREATE TABLE IF NOT EXISTS public.review_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  review_id UUID REFERENCES public.reviews(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  reason TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create loyalty_points_transactions table for transaction history
CREATE TABLE IF NOT EXISTS public.loyalty_points_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID NOT NULL,
  points INTEGER NOT NULL,
  transaction_type TEXT NOT NULL DEFAULT 'credit',
  description TEXT,
  restaurant_id UUID,
  program_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_points_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for marketing_campaigns
CREATE POLICY "Restaurant owners can manage campaigns" ON public.marketing_campaigns
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.restaurants r 
    WHERE r.id = marketing_campaigns.restaurant_id 
    AND r.admin_id = auth.uid()
  )
);

-- RLS Policies for promotions
CREATE POLICY "Anyone can view active promotions" ON public.promotions
FOR SELECT USING (is_active = true);

CREATE POLICY "Restaurant owners can manage promotions" ON public.promotions
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.restaurants r 
    WHERE r.id = promotions.restaurant_id 
    AND r.admin_id = auth.uid()
  )
);

-- RLS Policies for marketing_subscribers
CREATE POLICY "Restaurant owners can manage subscribers" ON public.marketing_subscribers
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.restaurants r 
    WHERE r.id = marketing_subscribers.restaurant_id 
    AND r.admin_id = auth.uid()
  )
);

-- RLS Policies for error_logs (admins only)
CREATE POLICY "Admins can view error logs" ON public.error_logs
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE customer_id = auth.uid() 
    AND role IN ('admin', 'superadmin')
  )
);

CREATE POLICY "Anyone can insert error logs" ON public.error_logs
FOR INSERT WITH CHECK (true);

-- RLS Policies for review_likes
CREATE POLICY "Users can manage own likes" ON public.review_likes
FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Anyone can view likes" ON public.review_likes
FOR SELECT USING (true);

-- RLS Policies for review_reports
CREATE POLICY "Users can create reports" ON public.review_reports
FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can view own reports" ON public.review_reports
FOR SELECT USING (user_id = auth.uid());

-- RLS Policies for loyalty_points_transactions
CREATE POLICY "Users can view own transactions" ON public.loyalty_points_transactions
FOR SELECT USING (customer_id = auth.uid());

CREATE POLICY "Users can insert own transactions" ON public.loyalty_points_transactions
FOR INSERT WITH CHECK (customer_id = auth.uid());