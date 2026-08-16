-- Fix RLS policy for reservations table to allow authenticated users to insert
-- The issue is that auth.uid() might not be available in all contexts

-- Drop the existing insert policy
DROP POLICY IF EXISTS "Users can insert their own reservations" ON public.reservations;

-- Create a more permissive insert policy
-- Allow insert if user_id matches auth.uid() OR if auth.uid() is not null (authenticated)
CREATE POLICY "Users can insert their own reservations" ON public.reservations
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL AND auth.uid() = user_id
    );

-- Also ensure RLS is enabled
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
