import fetch from 'node-fetch';

const SUPABASE_URL = 'https://reewcfpjlnufktvahtii.supabase.co';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlZXdjZnBqbG51Zmt0dmFodGlpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjA3NDE1NSwiZXhwIjoyMDU3NjUwMTU1fQ.1hl4zHMk-1S4DRbCXXAtDu3QWKHu5NMqJfYQXekdyCw';

// First, create an RPC function to run the SQL
const createRpcSql = `
CREATE OR REPLACE FUNCTION public.exec_admin_sql(sql_query text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  EXECUTE sql_query;
END;
$$;
`;

async function main() {
  console.log('Creating admin RPC function...');
  
  // Create the function via REST API
  const createResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_admin_sql`, {
    method: 'POST',
    headers: {
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal',
    },
    body: JSON.stringify({}),
  });

  console.log('Create function response:', createResponse.status, await createResponse.text());
  
  // Now run the RLS fix via the RPC function
  const rlsSql = `
    DROP POLICY IF EXISTS "Users can insert their own reservations" ON public.reservations;
    DROP POLICY IF EXISTS "Users can update their own reservations" ON public.reservations;
    DROP POLICY IF EXISTS "Users can view their own reservations" ON public.reservations;
    DROP POLICY IF EXISTS "Staff can update restaurant reservations" ON public.reservations;
    DROP POLICY IF EXISTS "Staff can view restaurant reservations" ON public.reservations;
    DROP POLICY IF EXISTS "Admins can view all reservations" ON public.reservations;
    DROP POLICY IF EXISTS "Bookings visible after 2024-01-01" ON public.reservations;

    ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

    CREATE POLICY "Users can insert own reservations"
      ON public.reservations FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);

    CREATE POLICY "Users can view own reservations"
      ON public.reservations FOR SELECT TO authenticated
      USING (auth.uid() = user_id);

    CREATE POLICY "Users can update own reservations"
      ON public.reservations FOR UPDATE TO authenticated
      USING (auth.uid() = user_id);

    CREATE POLICY "Restaurant staff can view reservations"
      ON public.reservations FOR SELECT TO authenticated
      USING (
        EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = reservations.restaurant_id AND r.admin_id = auth.uid())
        OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.restaurant_id = reservations.restaurant_id AND ur.role IN ('restaurant_owner', 'restaurant_manager', 'restaurant_staff'))
        OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('superadmin', 'system_admin'))
      );

    CREATE POLICY "Restaurant staff can update reservations"
      ON public.reservations FOR UPDATE TO authenticated
      USING (
        EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = reservations.restaurant_id AND r.admin_id = auth.uid())
        OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.restaurant_id = reservations.restaurant_id AND ur.role IN ('restaurant_owner', 'restaurant_manager', 'restaurant_staff'))
        OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('superadmin', 'system_admin'))
      );

    CREATE POLICY "Admins can view all reservations"
      ON public.reservations FOR SELECT TO authenticated
      USING (
        EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('superadmin', 'system_admin'))
      );
  `;

  console.log('\nRunning RLS fix via RPC...');
  const rlsResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_admin_sql`, {
    method: 'POST',
    headers: {
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal',
    },
    body: JSON.stringify({ sql_query: rlsSql }),
  });

  const rlsText = await rlsResponse.text();
  console.log('RLS fix response:', rlsResponse.status, rlsText);
  
  // Clean up the helper function
  console.log('\nCleaning up helper function...');
  const dropResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_admin_sql`, {
    method: 'POST',
    headers: {
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal',
    },
    body: JSON.stringify({ sql_query: 'DROP FUNCTION IF EXISTS public.exec_admin_sql(text);' }),
  });
  
  console.log('Cleanup response:', dropResponse.status, await dropResponse.text());
}

main().catch(err => {
  console.error('Failed:', err);
  process.exit(1);
});
