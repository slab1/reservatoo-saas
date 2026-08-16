import fetch from 'node-fetch';

const PROJECT_REF = 'reewcfpjlnufktvahtii';
const ACCESS_TOKEN = 'sbp_5cda1778bf85a29d0410448579ad2b17e4201e44';

const sql = `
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
  console.log('Executing SQL on remote database...');
  
  const response = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/sql`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal',
    },
    body: JSON.stringify({ query: sql }),
  });

  const text = await response.text();
  
  if (!response.ok) {
    console.error(`Error (${response.status}):`, text);
    process.exit(1);
  }

  console.log('SQL executed successfully!');
  console.log('Response:', text);
}

main().catch(err => {
  console.error('Failed:', err);
  process.exit(1);
});
