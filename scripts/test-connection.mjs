import fetch from 'node-fetch';

const SUPABASE_URL = 'https://reewcfpjlnufktvahtii.supabase.co';
const ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'MISSING_SUPABASE_ANON_KEY';

try {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/reservations?limit=1`, {
    headers: { 'apikey': ANON_KEY, 'Accept': 'application/json' }
  });
  console.log(`Status: ${res.status}`);
  console.log(await res.text());
} catch (e) {
  console.error('Connection failed:', e.message);
}
