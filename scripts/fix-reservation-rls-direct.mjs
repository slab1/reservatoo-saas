import postgres from 'postgres';

const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlZXdjZnBqbG51Zmt0dmFodGlpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjA3NDE1NSwiZXhwIjoyMDU3NjUwMTU1fQ.1hl4zHMk-1S4DRbCXXAtDu3QWKHu5NMqJfYQXekdyCw';
const PROJECT_REF = 'reewcfpjlnufktvahtii';

const sql = postgres(`postgres://postgres.${PROJECT_REF}:${encodeURIComponent(SERVICE_ROLE_KEY)}@db.${PROJECT_REF}.supabase.co:5432/postgres`, {
  ssl: 'require',
  connect_timeout: 10,
  host: `db.${PROJECT_REF}.supabase.co`,
  family: 4,
});

const fixSql = `
-- Fix RLS policies on reservations table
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
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = reservations.restaurant_id
      AND r.admin_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.restaurant_id = reservations.restaurant_id
      AND ur.role IN ('restaurant_owner', 'restaurant_manager', 'restaurant_staff')
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role IN ('superadmin', 'system_admin')
    )
  );

CREATE POLICY "Restaurant staff can update reservations"
  ON public.reservations FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = reservations.restaurant_id
      AND r.admin_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.restaurant_id = reservations.restaurant_id
      AND ur.role IN ('restaurant_owner', 'restaurant_manager', 'restaurant_staff')
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role IN ('superadmin', 'system_admin')
    )
  );

CREATE POLICY "Admins can view all reservations"
  ON public.reservations FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role IN ('superadmin', 'system_admin')
    )
  );
`;

async function main() {
  console.log('Connecting to remote database...');
  try {
    await sql`SELECT 1`;
    console.log('Connected. Executing RLS fix...');
    
    const result = await sql.unsafe(fixSql);
    console.log('RLS policies updated successfully!');
    console.log('Result:', result);
  } catch (err) {
    console.error('Failed:', err.message);
  } finally {
    await sql.end();
  }
}

main();
