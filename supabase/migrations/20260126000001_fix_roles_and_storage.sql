-- Migration to fix roles consistency and storage policies
DO $$ 
BEGIN
    -- 1. Ensure user_roles has a CHECK constraint for valid roles
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_roles_role_check'
    ) THEN
        ALTER TABLE public.user_roles 
        ADD CONSTRAINT user_roles_role_check 
        CHECK (role IN ('superadmin', 'system_admin', 'admin', 'restaurant_owner', 'restaurant_manager', 'inventory_manager', 'restaurant_staff', 'customer'));
    END IF;

    -- 2. Ensure restaurant_staff has a CHECK constraint for valid roles (expanding if necessary)
    -- First, drop the old constraint if it exists to update it
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'restaurant_staff_role_check'
    ) THEN
        ALTER TABLE public.restaurant_staff DROP CONSTRAINT restaurant_staff_role_check;
    END IF;
    
    -- Also check for the inline check constraint name if it was created that way
    -- Usually it's something like restaurant_staff_role_check1 or similar, but we can try to re-apply it cleanly
    ALTER TABLE public.restaurant_staff 
    DROP CONSTRAINT IF EXISTS restaurant_staff_role_check;
    
    -- Apply the updated constraint
    ALTER TABLE public.restaurant_staff 
    ADD CONSTRAINT restaurant_staff_role_check 
    CHECK (role IN ('manager', 'host', 'server', 'waiter', 'chef', 'bartender', 'cleaner', 'inventory_manager', 'owner', 'other'));

    -- 3. Ensure Storage Buckets exist and are public
    -- First, ensure the storage schema exists (it usually does)
    CREATE SCHEMA IF NOT EXISTS storage;

    -- Create buckets if they don't exist
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES 
        ('restaurant-images', 'restaurant-images', true, 10485760, '{image/*}'),
        ('avatars', 'avatars', true, 5242880, '{image/*}')
    ON CONFLICT (id) DO UPDATE SET 
        public = EXCLUDED.public,
        file_size_limit = EXCLUDED.file_size_limit,
        allowed_mime_types = EXCLUDED.allowed_mime_types;

    -- 4. Update Storage Policies for better admin coverage
    -- Enable RLS if not already enabled
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

    -- Drop old policies to recreate them
    DROP POLICY IF EXISTS "Staff can upload restaurant images" ON storage.objects;
    DROP POLICY IF EXISTS "Staff can update restaurant images" ON storage.objects;
    DROP POLICY IF EXISTS "Staff can delete restaurant images" ON storage.objects;
    DROP POLICY IF EXISTS "Public Access to Restaurant Images" ON storage.objects;
    DROP POLICY IF EXISTS "Anyone can upload restaurant images" ON storage.objects;

    -- Select policy (Public)
    CREATE POLICY "Public Access to Restaurant Images" ON storage.objects
      FOR SELECT 
      USING (bucket_id = 'restaurant-images');

    -- Recreate policies with full admin role coverage
    -- We use a more permissive check first to ensure it works, then refine
    CREATE POLICY "Staff can upload restaurant images" ON storage.objects
      FOR INSERT 
      TO authenticated
      WITH CHECK (
        bucket_id = 'restaurant-images' AND (
          EXISTS (
            SELECT 1 FROM public.user_roles
            WHERE user_id = auth.uid() 
            AND role IN ('superadmin', 'system_admin', 'admin', 'restaurant_owner', 'restaurant_manager')
          ) OR
          EXISTS (
            SELECT 1 FROM public.restaurant_staff
            WHERE user_id = auth.uid()
          )
        )
      );

    CREATE POLICY "Staff can update restaurant images" ON storage.objects
      FOR UPDATE 
      TO authenticated
      USING (
        bucket_id = 'restaurant-images' AND (
          EXISTS (
            SELECT 1 FROM public.user_roles
            WHERE user_id = auth.uid() 
            AND role IN ('superadmin', 'system_admin', 'admin', 'restaurant_owner', 'restaurant_manager')
          ) OR
          EXISTS (
            SELECT 1 FROM public.restaurant_staff
            WHERE user_id = auth.uid()
          )
        )
      );

    CREATE POLICY "Staff can delete restaurant images" ON storage.objects
      FOR DELETE 
      TO authenticated
      USING (
        bucket_id = 'restaurant-images' AND (
          EXISTS (
            SELECT 1 FROM public.user_roles
            WHERE user_id = auth.uid() 
            AND role IN ('superadmin', 'system_admin', 'admin', 'restaurant_owner', 'restaurant_manager')
          ) OR
          EXISTS (
            SELECT 1 FROM public.restaurant_staff
            WHERE user_id = auth.uid()
          )
        )
      );

END $$;
