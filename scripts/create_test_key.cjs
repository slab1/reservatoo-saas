const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const supabaseUrl = 'https://reewcfpjlnufktvahtii.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'MISSING_SUPABASE_ANON_KEY';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function createTestKey() {
  console.log('Querying for existing API keys...');
  const { data: keys, error: kError } = await supabase
    .from('api_keys')
    .select('*');

  if (kError) {
    console.error('Error finding keys:', kError);
  } else {
    console.log('Found keys:', keys);
  }
}

createTestKey();