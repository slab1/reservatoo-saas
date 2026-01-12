
-- 1. Helper function to check if a user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE customer_id = auth.uid()
    AND role IN ('superadmin', 'system_admin', 'admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Audit log function to capture changes
CREATE OR REPLACE FUNCTION public.process_audit_log()
RETURNS TRIGGER AS $$
DECLARE
    old_data JSONB := NULL;
    new_data JSONB := NULL;
    changed_fields JSONB := '{}';
BEGIN
    IF (TG_OP = 'UPDATE') THEN
        old_data := to_jsonb(OLD);
        new_data := to_jsonb(NEW);
        -- Compute changed fields if needed, or just store both
    ELSIF (TG_OP = 'DELETE') THEN
        old_data := to_jsonb(OLD);
    ELSIF (TG_OP = 'INSERT') THEN
        new_data := to_jsonb(NEW);
    END IF;

    INSERT INTO public.audit_logs (
        table_name,
        action,
        event_type,
        old_data,
        new_data,
        user_id,
        record_id
    ) VALUES (
        TG_TABLE_NAME::TEXT,
        TG_OP,
        TG_OP,
        old_data,
        new_data,
        auth.uid(),
        COALESCE(NEW.id, OLD.id)::TEXT
    );

    IF (TG_OP = 'DELETE') THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Apply random ID generation and RLS to tables
-- We'll do this for a set of core tables. 
-- In a real scenario, we might want to loop through all tables in 'public' schema.

DO $$ 
DECLARE 
    t TEXT;
    tables_to_secure TEXT[] := ARRAY[
        'restaurants', 
        'restaurant_locations', 
        'tables', 
        'chefs', 
        'chef_bookings', 
        'reservations',
        'availability_rules',
        'restaurant_settings',
        'profiles'
    ];
BEGIN
    FOREACH t IN ARRAY tables_to_secure LOOP
        -- Ensure random ID generation if it's a UUID column
        -- (Assuming 'id' is the primary key and it's a UUID)
        EXECUTE format('ALTER TABLE public.%I ALTER COLUMN id SET DEFAULT gen_random_uuid()', t);

        -- Enable RLS
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);

        -- Drop existing write policies to start fresh
        EXECUTE format('DROP POLICY IF EXISTS "Admins can insert %I" ON public.%I', t, t);
        EXECUTE format('DROP POLICY IF EXISTS "Admins can update %I" ON public.%I', t, t);
        EXECUTE format('DROP POLICY IF EXISTS "Admins can delete %I" ON public.%I', t, t);
        
        -- Add Admin-only write policies
        EXECUTE format('CREATE POLICY "Admins can insert %I" ON public.%I FOR INSERT WITH CHECK (public.is_admin())', t, t);
        EXECUTE format('CREATE POLICY "Admins can update %I" ON public.%I FOR UPDATE USING (public.is_admin())', t, t);
        EXECUTE format('CREATE POLICY "Admins can delete %I" ON public.%I FOR DELETE USING (public.is_admin())', t, t);

        -- Add Audit Trigger
        EXECUTE format('DROP TRIGGER IF EXISTS audit_trigger_%I ON public.%I', t, t);
        EXECUTE format('CREATE TRIGGER audit_trigger_%I AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.process_audit_log()', t, t);
    END LOOP;
END $$;

-- 4. Specific policies for public read access where needed
-- For example, anyone can view restaurants and tables
CREATE POLICY "Public can view restaurants" ON public.restaurants FOR SELECT USING (true);
CREATE POLICY "Public can view locations" ON public.restaurant_locations FOR SELECT USING (true);
CREATE POLICY "Public can view tables" ON public.tables FOR SELECT USING (true);
CREATE POLICY "Public can view chefs" ON public.chefs FOR SELECT USING (true);

-- 5. User-specific policies (non-admins can still view their own data)
CREATE POLICY "Users can view their own reservations" ON public.reservations FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_admin());
