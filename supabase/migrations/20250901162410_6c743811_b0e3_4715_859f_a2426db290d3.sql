-- Fix RLS policies for marketing_subscribers table to prevent email harvesting

-- Drop existing potentially problematic policies
DROP POLICY IF EXISTS "Anyone can subscribe" ON public.marketing_subscribers;
DROP POLICY IF EXISTS "Restaurant Partners can manage marketing subscribers" ON public.marketing_subscribers;
DROP POLICY IF EXISTS "Restaurant owners can manage their subscribers" ON public.marketing_subscribers;

-- Create secure policies for marketing_subscribers table

-- Allow public to subscribe but only with basic validation
CREATE POLICY "Public can subscribe to marketing" 
ON public.marketing_subscribers 
FOR INSERT 
TO public
WITH CHECK (
  -- Basic validation: ensure required fields are provided
  email IS NOT NULL 
  AND email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
  AND restaurant_id IS NOT NULL
  AND status = 'active'
);

-- Only restaurant owners can view their subscribers
CREATE POLICY "Restaurant owners can view their subscribers" 
ON public.marketing_subscribers 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM restaurants 
    WHERE restaurants.id = marketing_subscribers.restaurant_id 
    AND restaurants.admin_id = auth.uid()
  )
  OR get_user_role(auth.uid()) = ANY (ARRAY['admin', 'superadmin'])
);

-- Only restaurant owners can update their subscribers
CREATE POLICY "Restaurant owners can update their subscribers" 
ON public.marketing_subscribers 
FOR UPDATE 
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM restaurants 
    WHERE restaurants.id = marketing_subscribers.restaurant_id 
    AND restaurants.admin_id = auth.uid()
  )
  OR get_user_role(auth.uid()) = ANY (ARRAY['admin', 'superadmin'])
)
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM restaurants 
    WHERE restaurants.id = marketing_subscribers.restaurant_id 
    AND restaurants.admin_id = auth.uid()
  )
  OR get_user_role(auth.uid()) = ANY (ARRAY['admin', 'superadmin'])
);

-- Only restaurant owners can delete their subscribers
CREATE POLICY "Restaurant owners can delete their subscribers" 
ON public.marketing_subscribers 
FOR DELETE 
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM restaurants 
    WHERE restaurants.id = marketing_subscribers.restaurant_id 
    AND restaurants.admin_id = auth.uid()
  )
  OR get_user_role(auth.uid()) = ANY (ARRAY['admin', 'superadmin'])
);

-- Restaurant partners can manage subscribers for their partner restaurants
CREATE POLICY "Restaurant partners can view partner subscribers" 
ON public.marketing_subscribers 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM partner_restaurants pr
    JOIN restaurant_partners rp ON pr.partner_id = rp.id
    WHERE pr.restaurant_id = marketing_subscribers.restaurant_id 
    AND rp.user_id = auth.uid()
  )
);

CREATE POLICY "Restaurant partners can update partner subscribers" 
ON public.marketing_subscribers 
FOR UPDATE 
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM partner_restaurants pr
    JOIN restaurant_partners rp ON pr.partner_id = rp.id
    WHERE pr.restaurant_id = marketing_subscribers.restaurant_id 
    AND rp.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM partner_restaurants pr
    JOIN restaurant_partners rp ON pr.partner_id = rp.id
    WHERE pr.restaurant_id = marketing_subscribers.restaurant_id 
    AND rp.user_id = auth.uid()
  )
);

CREATE POLICY "Restaurant partners can delete partner subscribers" 
ON public.marketing_subscribers 
FOR DELETE 
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM partner_restaurants pr
    JOIN restaurant_partners rp ON pr.partner_id = rp.id
    WHERE pr.restaurant_id = marketing_subscribers.restaurant_id 
    AND rp.user_id = auth.uid()
  )
);

-- Add audit logging for sensitive operations (optional but recommended)
CREATE OR REPLACE FUNCTION public.log_subscriber_access()
RETURNS TRIGGER AS $$
BEGIN
  -- Log when subscriber data is accessed for audit purposes
  INSERT INTO public.audit_logs (
    table_name, 
    operation, 
    user_id, 
    record_id, 
    timestamp
  ) VALUES (
    'marketing_subscribers',
    TG_OP,
    auth.uid(),
    COALESCE(NEW.id, OLD.id),
    now()
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create audit_logs table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name text NOT NULL,
  operation text NOT NULL,
  user_id uuid,
  record_id uuid,
  timestamp timestamp with time zone DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb
);

-- Enable RLS on audit_logs
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can view audit logs
CREATE POLICY "Only admins can view audit logs" 
ON public.audit_logs 
FOR SELECT 
TO authenticated
USING (get_user_role(auth.uid()) = ANY (ARRAY['admin', 'superadmin']));

-- Create trigger for audit logging (optional)
DROP TRIGGER IF EXISTS marketing_subscribers_audit_trigger ON public.marketing_subscribers;
CREATE TRIGGER marketing_subscribers_audit_trigger
  AFTER SELECT OR INSERT OR UPDATE OR DELETE ON public.marketing_subscribers
  FOR EACH ROW EXECUTE FUNCTION public.log_subscriber_access();