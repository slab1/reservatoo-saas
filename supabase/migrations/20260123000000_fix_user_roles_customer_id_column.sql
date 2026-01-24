
-- Fix broken RLS policy on user_roles that references non-existent customer_id column
-- The column should be user_id instead.

DO $$ 
BEGIN
    -- Drop the broken policy if it exists
    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'user_roles' 
        AND policyname = 'user_roles_select_own'
    ) THEN
        DROP POLICY "user_roles_select_own" ON public.user_roles;
    END IF;

    -- Recreate the policy with the correct column name
    CREATE POLICY "user_roles_select_own" ON public.user_roles
    FOR SELECT TO authenticated
    USING (user_id = auth.uid());

END $$;
