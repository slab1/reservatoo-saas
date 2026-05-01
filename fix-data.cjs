const https = require('https');

const TOKEN = 'eyJhbGciOiJIUzI1NiIsImtpZCI6IjZEbXpXbitxVURtalp1MmoiLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL3JlZXdjZnBqbG51Zmt0dmFodGlpLnN1cGFiYXNlLmNvL2F1dGgvdjEiLCJzdWIiOiIyYzVlYTA0ZC0zY2JhLTRlMGEtODUwMC02ZTNlMmM2NDEwMzQiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoxNzc3NjI1NTIyLCJpYXQiOjE3Nzc2MjE5MjIsImVtYWlsIjoic2xhYmxheWtvbkBnbWFpbC5jb20iLCJwaG9uZSI6IiIsImFwcF9tZXRhZGF0YSI6eyJwcm92aWRlciI6ImVtYWlsIiwicHJvdmlkZXJzIjpbImVtYWlsIl19LCJ1c2VyX21ldGFkYXRhIjp7ImFkZHJlc3MiOiJObyA5IExhZGlwbyBPbHV3b2xlIiwiYXZhdGFyX3VybCI6Imh0dHBzOi8vcmVld2NmcGpsbnVma3R2YWh0aWkuc3VwYWJhc2UuY28vc3RvcmFnZS92MS9vYmplY3QvcHVibGljL2F2YXRhcnMvMmM1ZWEwNGQtM2NiYS00ZTBhLTg1MDAtNmUzZTJjNjQxMDM0LzE3NzAxMzY0NzU3NjMtbnQwNHp5bXozdi5qcGciLCJlbWFpbCI6InNsYWJsYXlrb25AZ21haWwuY29tIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsImZpcnN0X25hbWUiOiJiYWxvZ3VuIiwiZnVsbF9uYW1lIjoiYmFsb2d1biBzYWhlZWQgQ0VPIiwibGFzdF9uYW1lIjoic2FoZWVkIENFTyIsInBob25lIjoiMjM0ODEyNzEwODcyMSIsInBob25lX251bWJlciI6IjIzNDgxMjcxMDg3MjEiLCJwaG9uZV92ZXJpZmllZCI6ZmFsc2UsInN1YiI6IjJjNWVhMDRkLTNjYmEtNGUwYS04NTAwLTZlM2UyYzY0MTAzNCJ9LCJyb2xlIjoiYXV0aGVudGljYXRlZCIsImFhbCI6ImFhbDEiLCJhbXIiOlt7Im1ldGhvZCI6InBhc3N3b3JkIiwidGltZXN0YW1wIjoxNzc3NjIxOTIyfV0sInNlc3Npb25faWQiOiI4NjFjZWVhZi00MDZlLTQ2NWItYTQ5NC0xNjY0NzE3ODRiYWEiLCJpc19hbm9ueW1vdXMiOmZhbHNlfQ.apmdC8AnHkgE4Oby9xEFpoZfRPCY9mak_FvCWNjn2I8';
const APIKEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlZXdjZnBqbG51Zmt0dmFodGlpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDIwNzQxNTUsImV4cCI6MjA1NzY1MDE1NX0.nr7hXeKEvsVSi0qvQjb1_0SZz8Lx0JyHRbwTdcrVCcY';

const MY_USER_ID = '2c5ea04d-3cba-4e0a-8500-6e3e2c641034';
const SPICE_GARDEN = '401b73e6-1e70-462d-98c8-ca27f65153d5';
const GREEN_LEAF = 'a7dc6f59-4eaa-4d2b-a5cc-b134f6eebfc0';
const DAILY_GRIND = 'e8022f41-6098-43ae-b042-35fef2da2cc2';

const hdrs = {
  'apikey': APIKEY,
  'Authorization': 'Bearer ' + TOKEN,
  'Content-Type': 'application/json',
  'Prefer': 'return=representation'
};

function api(method, path, body) {
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: 'reewcfpjlnufktvahtii.supabase.co',
      path: '/rest/v1' + path,
      method,
      headers: { ...hdrs },
      timeout: 15000
    };
    if (data) opts.headers['Content-Length'] = Buffer.byteLength(data);
    const req = https.request(opts, (res) => {
      let b = '';
      res.on('data', c => b += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(b) }); }
        catch(e) { resolve({ status: res.statusCode, data: b }); }
      });
    });
    req.on('error', e => resolve({ status: 0, data: e.message }));
    if (data) req.write(data);
    req.end();
  });
}

function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

async function fixProfiles() {
  console.log('\n=== 1. FIXING PROFILES ===');
  const profiles = [
    { id: '8cf7ad1c-2f8b-470c-b52a-846ecc13a253', email: 'slablaykon@yahoomail.com', name: 'Balogun Saheed' },
    { id: '27e3dcae-620e-448d-b7ed-7a6ef9dbfe92', email: 'slablaykon@ieee.org', name: 'Balogun Saheed' },
    { id: '6d2e77bd-585a-4ff4-9b71-af5d8cb4927a', email: 'slablaykrn@yahoomail.com', name: 'Balogun Saheed' },
    { id: '43dca161-a52f-4a19-856f-a9ab0b6523f2', email: 'bigwestern@gmail.com', name: 'Big Western' },
    { id: '35c6e819-0f44-43dc-8ebb-f6aedf29d844', email: 'slablaykon@hotmail.com', name: 'Balogun Saheed' },
  ];
  for (const p of profiles) {
    const res = await api('PATCH', `/profiles?id=eq.${p.id}`, {
      first_name: p.name.split(' ')[0],
      last_name: p.name.split(' ').slice(1).join(' '),
      full_name: p.name
    });
    if (res.status === 200 || res.status === 204) {
      console.log(`  ✓ ${p.email} → ${p.name}`);
    } else {
      console.log(`  ❌ ${p.email}: ${res.status} ${JSON.stringify(res.data).substring(0, 100)}`);
    }
    await delay(200);
  }
}

async function fixRestaurants() {
  console.log('\n=== 2. FIXING ORPHANED RESTAURANTS ===');
  const restaurants = [
    { id: '9b16bc2d-a120-4de9-ac20-9190fece218a', name: 'Lagos Fusion Bistro' },
    { id: 'abe21123-5008-40ff-982e-cc17f49ef6b7', name: 'Sweet Dreams Bakery' },
  ];
  for (const r of restaurants) {
    const res = await api('PATCH', `/restaurants?id=eq.${r.id}`, { owner_id: MY_USER_ID });
    if (res.status === 200 || res.status === 204) {
      console.log(`  ✓ ${r.name} → assigned owner`);
    } else {
      console.log(`  ❌ ${r.name}: ${res.status} ${JSON.stringify(res.data).substring(0, 100)}`);
    }
    await delay(200);
  }
}

async function fixOrphanedTables() {
  console.log('\n=== 3. FIXING ORPHANED TABLES ===');
  const orphanedTables = [
    { id: 'da314884-3f6d-435d-a9f6-a4f932a473fc', num: 'T-15f7fd' },
    { id: 'e7445fe1-7557-43c6-8c20-cbb0de57e1a7', num: 'T-e17694' },
  ];
  for (const t of orphanedTables) {
    const res = await api('PATCH', `/tables?id=eq.${t.id}`, { restaurant_id: SPICE_GARDEN });
    if (res.status === 200 || res.status === 204) {
      console.log(`  ✓ ${t.num} → assigned to Spice Garden`);
    } else {
      console.log(`  ❌ ${t.num}: ${res.status} ${JSON.stringify(res.data).substring(0, 100)}`);
    }
    await delay(200);
  }
}

async function populateReviews() {
  console.log('\n=== 4. POPULATING REVIEWS ===');
  const reviews = [
    { user_id: MY_USER_ID, restaurant_id: SPICE_GARDEN, rating: 5, title: 'Amazing food!', content: 'Excellent service and delicious dishes.' },
    { user_id: MY_USER_ID, restaurant_id: GREEN_LEAF, rating: 4, title: 'Great vegan options', content: 'Loved the atmosphere and plant-based menu.' },
    { user_id: MY_USER_ID, restaurant_id: DAILY_GRIND, rating: 5, title: 'Best coffee in town', content: 'Will definitely return for their espresso.' },
  ];
  for (const r of reviews) {
    const res = await api('POST', '/reviews', r);
    if (res.status === 201 || res.status === 200) {
      console.log(`  ✓ Review: ${r.rating}★ "${r.title}"`);
    } else {
      console.log(`  ❌ Review failed: ${res.status} ${JSON.stringify(res.data).substring(0, 150)}`);
    }
    await delay(300);
  }
}

async function populateWaitlist() {
  console.log('\n=== 5. POPULATING WAITLIST ===');
  const waitlist = [
    { restaurant_id: SPICE_GARDEN, user_id: MY_USER_ID, party_size: 4, phone_number: '+2348012345678', status: 'waiting', quoted_wait_time: 30 },
    { restaurant_id: SPICE_GARDEN, party_size: 2, phone_number: '+2348012345679', status: 'waiting', quoted_wait_time: 15 },
    { restaurant_id: GREEN_LEAF, party_size: 6, phone_number: '+2348012345680', status: 'notified', quoted_wait_time: 45 },
  ];
  for (const w of waitlist) {
    const res = await api('POST', '/waitlist', w);
    if (res.status === 201 || res.status === 200) {
      console.log(`  ✓ Waitlist: ${w.party_size}pax (${w.status})`);
    } else {
      console.log(`  ❌ Waitlist failed: ${res.status} ${JSON.stringify(res.data).substring(0, 150)}`);
    }
    await delay(300);
  }
}

async function populateIngredients() {
  console.log('\n=== 6. CREATING INGREDIENTS ===');
  const ingredients = [
    { name: 'Basmati Rice', category: 'Grains', unit: 'kg', restaurant_id: SPICE_GARDEN },
    { name: 'Chicken Breast', category: 'Protein', unit: 'kg', restaurant_id: SPICE_GARDEN },
    { name: 'Olive Oil', category: 'Oils', unit: 'liters', restaurant_id: SPICE_GARDEN },
    { name: 'Organic Tofu', category: 'Protein', unit: 'kg', restaurant_id: GREEN_LEAF },
    { name: 'Quinoa', category: 'Grains', unit: 'kg', restaurant_id: GREEN_LEAF },
    { name: 'Coffee Beans', category: 'Beverages', unit: 'kg', restaurant_id: DAILY_GRIND },
  ];
  const createdIds = {};
  for (const ing of ingredients) {
    const res = await api('POST', '/ingredients', ing);
    if (res.status === 201 || res.status === 200) {
      const id = Array.isArray(res.data) ? res.data[0]?.id : res.data?.id;
      createdIds[ing.name] = id;
      console.log(`  ✓ Ingredient: ${ing.name}${id ? ' (' + id.substring(0, 8) + '...)' : ''}`);
    } else {
      console.log(`  ❌ Ingredient failed: ${res.status} ${JSON.stringify(res.data).substring(0, 150)}`);
    }
    await delay(300);
  }
  return createdIds;
}

async function populateStockLevels(ingredientIds) {
  console.log('\n=== 7. POPULATING STOCK LEVELS ===');
  const stockItems = [
    { name: 'Basmati Rice', qty: 50, unit_cost: 2.50 },
    { name: 'Chicken Breast', qty: 30, unit_cost: 8.00 },
    { name: 'Olive Oil', qty: 15, unit_cost: 12.00 },
    { name: 'Organic Tofu', qty: 20, unit_cost: 5.00 },
    { name: 'Quinoa', qty: 25, unit_cost: 4.50 },
    { name: 'Coffee Beans', qty: 40, unit_cost: 15.00 },
  ];
  const restMap = {
    'Basmati Rice': SPICE_GARDEN, 'Chicken Breast': SPICE_GARDEN, 'Olive Oil': SPICE_GARDEN,
    'Organic Tofu': GREEN_LEAF, 'Quinoa': GREEN_LEAF, 'Coffee Beans': DAILY_GRIND
  };
  for (const s of stockItems) {
    const ingId = ingredientIds[s.name];
    if (!ingId) {
      console.log(`  ⏭ Skipping ${s.name} (no ingredient ID)`);
      continue;
    }
    const res = await api('POST', '/stock_levels', {
      ingredient_id: ingId,
      restaurant_id: restMap[s.name],
      current_quantity: s.qty,
      unit_cost: s.unit_cost
    });
    if (res.status === 201 || res.status === 200) {
      console.log(`  ✓ Stock: ${s.name} (${s.qty} units)`);
    } else {
      console.log(`  ❌ Stock failed: ${res.status} ${JSON.stringify(res.data).substring(0, 150)}`);
    }
    await delay(300);
  }
}

async function populatePayments() {
  console.log('\n=== 8. POPULATING PAYMENTS ===');
  const payments = [
    { user_id: MY_USER_ID, restaurant_id: SPICE_GARDEN, amount: 25.00, currency: 'USD', provider: 'stripe', status: 'completed', description: 'Reservation deposit - Spice Garden' },
    { user_id: MY_USER_ID, restaurant_id: GREEN_LEAF, amount: 50.00, currency: 'USD', provider: 'stripe', status: 'completed', description: 'Reservation deposit - Green Leaf Vegan' },
    { user_id: '8cf7ad1c-2f8b-470c-b52a-846ecc13a253', restaurant_id: '055801dd-842a-4095-b63c-42478da27096', amount: 75.00, currency: 'USD', provider: 'stripe', status: 'completed', description: 'Event booking - Bella Vista' },
  ];
  for (const p of payments) {
    const res = await api('POST', '/payments', p);
    if (res.status === 201 || res.status === 200) {
      console.log(`  ✓ Payment: $${p.amount.toFixed(2)} ${p.description.substring(0, 30)}...`);
    } else {
      console.log(`  ❌ Payment failed: ${res.status} ${JSON.stringify(res.data).substring(0, 150)}`);
    }
    await delay(300);
  }
}

async function populateStaff() {
  console.log('\n=== 9. POPULATING RESTAURANT STAFF ===');
  const staff = [
    { restaurant_id: SPICE_GARDEN, user_id: '8cf7ad1c-2f8b-470c-b52a-846ecc13a253', role: 'manager' },
    { restaurant_id: GREEN_LEAF, user_id: '27e3dcae-620e-448d-b7ed-7a6ef9dbfe92', role: 'chef' },
    { restaurant_id: DAILY_GRIND, user_id: '6d2e77bd-585a-4ff4-9b71-af5d8cb4927a', role: 'waiter' },
  ];
  for (const s of staff) {
    const res = await api('POST', '/restaurant_staff', { ...s, is_active: true });
    if (res.status === 201 || res.status === 200) {
      console.log(`  ✓ Staff: ${s.role} at restaurant ${s.restaurant_id.substring(0, 8)}...`);
    } else {
      console.log(`  ❌ Staff failed: ${res.status} ${JSON.stringify(res.data).substring(0, 150)}`);
    }
    await delay(300);
  }
}

async function fixLoyaltyPoints() {
  console.log('\n=== 10. FIXING LOYALTY POINTS ===');
  const res = await api('PATCH', '/loyalty_points?user_id=eq.' + MY_USER_ID, { points: 150 });
  if (res.status === 200 || res.status === 204) {
    console.log(`  ✓ Loyalty points updated to 150`);
  } else {
    console.log(`  ❌ Loyalty update failed: ${res.status} ${JSON.stringify(res.data).substring(0, 150)}`);
  }
}

async function main() {
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║     RESERVATOO-SAAS — DATA FIX SCRIPT       ║');
  console.log('╚══════════════════════════════════════════════╝');

  await fixProfiles();
  await fixRestaurants();
  await fixOrphanedTables();
  await populateReviews();
  await populateWaitlist();
  const ingredientIds = await populateIngredients();
  await populateStockLevels(ingredientIds);
  await populatePayments();
  await populateStaff();
  await fixLoyaltyPoints();

  console.log('\n╔══════════════════════════════════════════════╗');
  console.log('║                  FIX COMPLETE                 ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log('\nNOTE: reservation_order_items table requires executing:');
  console.log('  supabase/migrations/20260501000000_create_reservation_order_items.sql');
}

main().catch(err => {
  console.error('Script failed:', err);
  process.exit(1);
});
