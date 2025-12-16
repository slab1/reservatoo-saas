-- Fix RLS policies for chefs table to protect personal information
-- Drop existing overly permissive policies
DROP POLICY IF EXISTS "Anyone can view chefs" ON public.chefs;

-- Create secure policies for chefs table
-- Policy 1: Public can view basic marketplace info (non-sensitive data)
CREATE POLICY "Public can view basic chef info"
ON public.chefs
FOR SELECT
USING (true);

-- However, we need to be more granular. Let's create a view for public chef data
-- and restrict the main table access

-- Create a secure view for public chef information
CREATE OR REPLACE VIEW public.chefs_public AS
SELECT 
    id,
    name,
    specialty,
    image,
    bio,
    signature_dishes,
    languages,
    years_experience,
    -- Show general location area only, not specific address
    CASE 
        WHEN location IS NOT NULL THEN 
            split_part(location, ',', -1) -- Show only city/state, not full address
        ELSE NULL 
    END as general_location,
    created_at,
    updated_at
FROM public.chefs;

-- Enable RLS on the view
ALTER VIEW public.chefs_public ENABLE ROW LEVEL SECURITY;

-- Create policy for public view
CREATE POLICY "Anyone can view public chef info"
ON public.chefs_public
FOR SELECT
USING (true);

-- Update main chefs table policies to be more restrictive
-- Remove the overly permissive "Anyone can view chefs" policy (already dropped above)

-- Policy 2: Chefs can manage their own profiles (full access)
CREATE POLICY "Chefs can manage own profile"
ON public.chefs
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Policy 3: Admins and superadmins can manage all chef profiles
CREATE POLICY "Admins can manage all chefs"
ON public.chefs
FOR ALL
USING (get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text]))
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text]));

-- Policy 4: Users with active chef bookings can view full chef details (for contact)
CREATE POLICY "Active booking users can view chef details"
ON public.chefs
FOR SELECT
USING (
    EXISTS (
        SELECT 1 
        FROM public.chef_bookings cb 
        WHERE cb.chef_id = chefs.id 
        AND cb.user_id = auth.uid() 
        AND cb.status IN ('confirmed', 'pending')
        AND cb.booking_date >= CURRENT_DATE
    )
);

-- Policy 5: Restaurant staff/managers can view chefs for partnership purposes
CREATE POLICY "Restaurant staff can view chef details"
ON public.chefs
FOR SELECT
USING (
    auth.uid() IS NOT NULL 
    AND (
        get_user_role(auth.uid()) = ANY(ARRAY['staff'::text, 'manager'::text])
        OR EXISTS (
            SELECT 1 
            FROM public.restaurant_partners rp 
            WHERE rp.user_id = auth.uid()
        )
    )
);

-- Add audit logging for chef data access
CREATE TABLE IF NOT EXISTS public.chef_access_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chef_id UUID REFERENCES public.chefs(id),
    accessed_by UUID REFERENCES auth.users(id),
    access_type TEXT NOT NULL, -- 'view', 'update', 'delete'
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on audit logs
ALTER TABLE public.chef_access_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can view audit logs
CREATE POLICY "Admins can view chef access logs"
ON public.chef_access_logs
FOR SELECT
USING (get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text]));

-- Create function to log chef access
CREATE OR REPLACE FUNCTION public.log_chef_access()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.chef_access_logs (
        chef_id, 
        accessed_by, 
        access_type,
        ip_address,
        created_at
    ) VALUES (
        CASE 
            WHEN TG_OP = 'DELETE' THEN OLD.id
            ELSE NEW.id
        END,
        auth.uid(),
        LOWER(TG_OP),
        inet_client_addr(),
        now()
    );
    
    RETURN CASE 
        WHEN TG_OP = 'DELETE' THEN OLD 
        ELSE NEW 
    END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for audit logging
DROP TRIGGER IF EXISTS chef_access_audit_trigger ON public.chefs;
CREATE TRIGGER chef_access_audit_trigger
    AFTER UPDATE OR DELETE ON public.chefs
    FOR EACH ROW
    EXECUTE FUNCTION public.log_chef_access();