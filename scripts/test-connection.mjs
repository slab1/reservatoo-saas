import fetch from 'node-fetch';

const SUPABASE_URL = 'https://reewcfpjlnufktvahtii.supabase.co';
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlZXdjZnBqbG51Zmt0dmFodGlpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDIwNzQxNTUsImV4cCI6MjA1NzY1MDE1NX0.nr7hXeKEvsVSi0qvQjb1_0SZz8Lx0JyHRbwTdcrVCcY';

try {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/reservations?limit=1`, {
    headers: { 'apikey': ANON_KEY, 'Accept': 'application/json' }
  });
  console.log(`Status: ${res.status}`);
  console.log(await res.text());
} catch (e) {
  console.error('Connection failed:', e.message);
}
