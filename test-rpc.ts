
import { supabase } from './src/integrations/supabase/client';

async function testEnhanced() {
  const locationId = 'some-uuid'; // I need a real one
  const { data, error } = await supabase.rpc('get_available_tables_enhanced', {
    p_location_id: locationId,
    p_reservation_date: '2026-01-20',
    p_reservation_time: '19:00:00',
    p_party_size: 6,
    p_duration_minutes: 90
  });
  console.log(data);
}
