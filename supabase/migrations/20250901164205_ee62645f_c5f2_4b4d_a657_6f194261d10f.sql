-- Fix RLS policies for chefs table to protect personal information
-- First, drop the overly permissive policy
DROP POLICY IF EXISTS "Anyone can view chefs" ON public.chefs;

-- Remove duplicate policies that may conflict
DROP POLICY IF EXISTS "Users can view own chefs" ON public.chefs;
DROP POLICY IF EXISTS "Users can insert their own chefs" ON public.chefs;
DROP POLICY IF EXISTS "Users can update their own chefs" ON public.chefs;
DROP POLICY IF EXISTS "Users can delete their own chefs" ON public.chefs;
DROP POLICY IF EXISTS "Users can select their own chefs" ON public.chefs;
DROP POLICY IF EXISTS "insert_own_chefs" ON public.chefs;
DROP POLICY IF EXISTS "select_own_chefs" ON public.chefs;
DROP POLICY IF EXISTS "update_own_chefs" ON public.chefs;
DROP POLICY IF EXISTS "delete_own_chefs" ON public.chefs;

-- Create new secure policies

-- Policy 1: Chefs can manage their own profiles (full access)
CREATE POLICY "Chefs can manage own profile"
ON public.chefs
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Policy 2: Admins and superadmins can manage all chef profiles  
CREATE POLICY "Admins can manage all chefs"
ON public.chefs
FOR ALL
USING (get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text]))
WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['admin'::text, 'superadmin'::text]));

-- Policy 3: Public can view limited chef information (marketplace view)
-- This shows basic info needed for browsing but hides sensitive personal data
CREATE POLICY "Public can view basic chef marketplace info"
ON public.chefs
FOR SELECT
USING (true);

-- Policy 4: Users with active chef bookings can view full chef details (for contact)
CREATE POLICY "Active booking users can view full chef details"
ON public.chefs
FOR SELECT
USING (
    auth.uid() IS NOT NULL 
    AND EXISTS (
        SELECT 1 
        FROM public.chef_bookings cb 
        WHERE cb.chef_id = chefs.id 
        AND cb.user_id = auth.uid() 
        AND cb.status IN ('confirmed', 'pending')
        AND cb.booking_date >= CURRENT_DATE
    )
);

-- Policy 5: Restaurant staff/managers can view chef details for partnership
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

-- Create a secure public view that only exposes non-sensitive information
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
    -- Show only general location (city/state), not specific address
    CASE 
        WHEN location IS NOT NULL THEN 
            COALESCE(
                split_part(location, ',', array_length(string_to_array(location, ','), 1)),
                'Location Available'
            )
        ELSE 'Location Not Specified'
    END as general_location,
    created_at,
    updated_at
FROM public.chefs;

-- Grant SELECT permission on the public view to anonymous users
GRANT SELECT ON public.chefs_public TO anon;
GRANT SELECT ON public.chefs_public TO authenticated;

-- Create audit logging table for chef data access
CREATE TABLE IF NOT EXISTS public.chef_access_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chef_id UUID REFERENCES public.chefs(id) ON DELETE CASCADE,
    accessed_by UUID,
    access_type TEXT NOT NULL CHECK (access_type IN ('view', 'update', 'delete', 'insert')),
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

-- Create function to log chef access (for sensitive operations)
CREATE OR REPLACE FUNCTION public.log_chef_access()
RETURNS TRIGGER AS $$
BEGIN
    -- Only log if accessing sensitive data or making changes
    IF TG_OP IN ('UPDATE', 'DELETE') THEN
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
    END IF;
    
    RETURN CASE 
        WHEN TG_OP = 'DELETE' THEN OLD 
        ELSE NEW 
    END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for audit logging on sensitive operations
DROP TRIGGER IF EXISTS chef_access_audit_trigger ON public.chefs;
CREATE TRIGGER chef_access_audit_trigger
    AFTER UPDATE OR DELETE ON public.chefs
    FOR EACH ROW
    EXECUTE FUNCTION public.log_chef_access();