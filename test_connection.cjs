const { createClient } = require('@supabase/supabase-js');

async function testConnection() {
  const supabaseUrl = 'https://reewcfpjlnufktvahtii.supabase.co';
  const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlZXdjZnBqbG51Zmt0dmFodGlpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDIwNzQxNTUsImV4cCI6MjA1NzY1MDE1NX0.nr7hXeKEvsVSi0qvQjb1_0SZz8Lx0JyHRbwTdcrVCcY';
  const supabase = createClient(supabaseUrl, supabaseKey);

  console.log('Testing connection...');
  const { data, error } = await supabase.from('restaurants').select('id').limit(1);
  
  if (error) {
    console.error('Connection error:', error);
  } else {
    console.log('Connection success! Data:', data);
  }
}

testConnection();
