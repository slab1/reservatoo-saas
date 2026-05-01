const https = require('https');

const TOKEN = 'eyJhbGciOiJIUzI1NiIsImtpZCI6IjZEbXpXbitxVURtalp1MmoiLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL3JlZXdjZnBqbG51Zmt0dmFodGlpLnN1cGFiYXNlLmNvL2F1dGgvdjEiLCJzdWIiOiIyYzVlYTA0ZC0zY2JhLTRlMGEtODUwMC02ZTNlMmM2NDEwMzQiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoxNzc3NjM2MDU3LCJpYXQiOjE3Nzc2MzI0NTcsImVtYWlsIjoic2xhYmxheWtvbkBnbWFpbC5jb20iLCJwaG9uZSI6IiIsImFwcF9tZXRhZGF0YSI6eyJwcm92aWRlciI6ImVtYWlsIiwicHJvdmlkZXJzIjpbImVtYWlsIl19LCJ1c2VyX21ldGFkYXRhIjp7ImFkZHJlc3MiOiJObyA5IExhZGlwbyBPbHV3b2xlIiwiYXZhdGFyX3VybCI6Imh0dHBzOi8vcmVld2NmcGpsbnVma3R2YWh0aWkuc3VwYWJhc2UuY28vc3RvcmFnZS92MS9vYmplY3QvcHVibGljL2F2YXRhcnMvMmM1ZWEwNGQtM2NiYS00ZTBhLTg1MDAtNmUzZTJjNjQxMDM0LzE3NzAxMzY0NzU3NjMtbnQwNHp5bXozdi5qcGciLCJlbWFpbCI6InNsYWJsYXlrb25AZ21haWwuY29tIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsImZpcnN0X25hbWUiOiJiYWxvZ3VuIiwiZnVsbF9uYW1lIjoiYmFsb2d1biBzYWhlZWQgQ0VPIiwibGFzdF9uYW1lIjoic2FoZWVkIENFTyIsInBob25lIjoiMjM0ODEyNzEwODcyMSIsInBob25lX251bWJlciI6IjIzNDgxMjcxMDg3MjEiLCJwaG9uZV92ZXJpZmllZCI6ZmFsc2UsInN1YiI6IjJjNWVhMDRkLTNjYmEtNGUwYS04NTAwLTZlM2UyYzY0MTAzNCJ9LCJyb2xlIjoiYXV0aGVudGljYXRlZCIsImFhbCI6ImFhbDEiLCJhbXIiOlt7Im1ldGhvZCI6InBhc3N3b3JkIiwidGltZXN0YW1wIjoxNzc3NjMyNDU3fV0sInNlc3Npb25faWQiOiIyMjg2ZjQ3ZC03MDcyLTQ1YTQtOTAyNC01YWQwMjE2ZjA4NjUiLCJpc19hbm9ueW1vdXMiOmZhbHNlfQ.OcXW6Kr_euMjtYQf6_nK2bdWL2D4GUkMUEwcCFTp-ak';

const APIKEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlZXdjZnBqbG51Zmt0dmFodGlpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDIwNzQxNTUsImV4cCI6MjA1NzY1MDE1NX0.nr7hXeKEvsVSi0qvQjb1_0SZz8Lx0JyHRbwTdcrVCcY';

const headers = {
  'apikey': APIKEY,
  'Authorization': 'Bearer ' + TOKEN,
  'Content-Type': 'application/json',
  'Prefer': 'count=exact'
};

function supabaseGet(path) {
  return new Promise((resolve) => {
    const opts = {
      hostname: 'reewcfpjlnufktvahtii.supabase.co',
      path: path,
      method: 'GET',
      headers: { ...headers },
      timeout: 10000
    };
    const req = https.request(opts, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(body)); } catch(e) { resolve(body); }
      });
    });
    req.on('error', (e) => resolve({ error: e.message }));
    req.end();
  });
}

function supabasePost(path, body) {
  return new Promise((resolve) => {
    const data = JSON.stringify(body);
    const opts = {
      hostname: 'reewcfpjlnufktvahtii.supabase.co',
      path: path,
      method: 'POST',
      headers: { ...headers, 'Content-Length': Buffer.byteLength(data) },
      timeout: 10000
    };
    const req = https.request(opts, (res) => {
      let b = '';
      res.on('data', (chunk) => b += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(b)); } catch(e) { resolve(b); }
      });
    });
    req.on('error', (e) => resolve({ error: e.message }));
    req.write(data);
    req.end();
  });
}

let totalChecks = 0;
let totalErrors = 0;
let totalWarnings = 0;
let report = [];

function log(level, category, message, details = '') {
  totalChecks++;
  if (level === 'ERROR') totalErrors++;
  if (level === 'WARN') totalWarnings++;
  report.push({ level, category, message, details });
  const icon = level === 'ERROR' ? '❌' : level === 'WARN' ? '⚠️' : '✓';
  console.log(`  ${icon} [${category}] ${message}${details ? ' — ' + details : ''}`);
}

async function runDiagnostics() {
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║     RESERVATOO-SAAS — SUPABASE SYSTEM DIAGNOSTIC REPORT     ║');
  console.log('║     Generated: ' + new Date().toISOString().padEnd(42) + '║');
  console.log('╚══════════════════════════════════════════════════════════════╝\n');

  const userId = '2c5ea04d-3cba-4e0a-8500-6e3e2c641034';

  // 1. DATABASE TABLES HEALTH
  console.log('\n📊 1. DATABASE TABLES — RECORD COUNTS & HEALTH');
  const tables = [
    'profiles', 'restaurants', 'tables', 'table_combinations',
    'menu_categories', 'menu_items', 'reservations', 'reviews',
    'user_favorites', 'loyalty_points', 'loyalty_programs', 'loyalty_rewards',
    'payments', 'payment_methods', 'subscription_plans', 'user_roles',
    'restaurant_staff', 'staff_schedules', 'waitlist', 'chef_bookings',
    'stock_levels', 'stock_transactions', 'notifications',
    'special_events', 'reservation_order_items',
    'restaurant_settings', 'customer_preferences', 'booking_audit_log',
    'system_settings', 'events', 'restaurant_partners',
    'loyalty_redemptions', 'loyalty_points_transactions', 'orders'
  ];

  for (const table of tables) {
    try {
      const data = await supabaseGet('/rest/v1/' + table + '?limit=1');
      if (data.error) {
        if (data.code === '42P01') {
          log('WARN', 'DB', table + ' table does not exist');
        } else if (data.code === 'PGRST200' || data.message?.includes('failed')) {
          log('ERROR', 'DB', table + ' — query failed: ' + data.message);
        } else {
          log('WARN', 'DB', table + ' — ' + (data.code || data.message || 'unknown error'));
        }
      } else if (data.code) {
        if (data.code === '42P01' || data.code === 'PGRST205') {
          log('WARN', 'DB', table + ' table does not exist');
        } else {
          log('WARN', 'DB', table + ' — ' + data.code + ': ' + data.message);
        }
      } else if (Array.isArray(data)) {
        log('OK', 'DB', table + ' — accessible (' + data.length + ' sample rows)');
      } else {
        log('WARN', 'DB', table + ' — unexpected response type');
      }
    } catch(e) {
      log('ERROR', 'DB', table + ' — network error: ' + e.message);
    }
  }

  // 2. AUTH USERS
  console.log('\n🔐 2. AUTH USERS — AUDIT');
  const authUsers = await supabaseGet('/rest/v1/profiles?limit=50');
  if (Array.isArray(authUsers)) {
    log('OK', 'Auth', authUsers.length + ' profiles in database');
    // Check for missing fields
    let missingEmail = 0, missingName = 0, inactive = 0;
    for (const u of authUsers) {
      if (!u.email) missingEmail++;
      if (!u.full_name && !u.first_name) missingName++;
      if (u.is_active === false) inactive++;
    }
    if (missingEmail > 0) log('WARN', 'Auth', missingEmail + ' profiles missing email');
    if (missingName > 0) log('WARN', 'Auth', missingName + ' profiles missing name');
    if (inactive > 0) log('WARN', 'Auth', inactive + ' inactive profiles');
    else log('OK', 'Auth', 'All profiles are active');
  } else {
    log('ERROR', 'Auth', 'Could not fetch profiles: ' + JSON.stringify(authUsers).substring(0, 100));
  }

  // 3. USER ROLES
  console.log('\n🎭 3. USER ROLES — AUDIT');
  const roles = await supabaseGet('/rest/v1/user_roles?select=*,role:role_id&limit=50');
  if (Array.isArray(roles)) {
    log('OK', 'Roles', roles.length + ' role assignments');
    const roleCounts = {};
    let orphaned = 0;
    for (const r of roles) {
      const roleName = r.role || r.role_id;
      roleCounts[roleName] = (roleCounts[roleName] || 0) + 1;
      if (!r.user_id) orphaned++;
    }
    log('OK', 'Roles', 'Role distribution: ' + JSON.stringify(roleCounts));
    if (orphaned > 0) log('ERROR', 'Roles', orphaned + ' orphaned role assignments (no user_id)');
  } else {
    log('ERROR', 'Roles', 'Could not fetch roles: ' + JSON.stringify(roles).substring(0, 100));
  }

  // 4. RESTAURANTS
  console.log('\n🍽️ 4. RESTAURANTS — AUDIT');
  const restaurants = await supabaseGet('/rest/v1/restaurants?limit=50&select=id,name,owner_id,cuisine_type,status,address');
  if (Array.isArray(restaurants)) {
    log('OK', 'Restaurants', restaurants.length + ' restaurants');
    let noOwner = 0, noName = 0, inactive = 0;
    for (const r of restaurants) {
      if (!r.owner_id) noOwner++;
      if (!r.name) noName++;
      if (r.status === 'inactive' || r.status === 'closed') inactive++;
    }
    if (noOwner > 0) log('ERROR', 'Restaurants', noOwner + ' restaurants with no owner');
    if (noName > 0) log('WARN', 'Restaurants', noName + ' restaurants with no name');
    if (inactive > 0) log('WARN', 'Restaurants', inactive + ' inactive/closed restaurants');
    else log('OK', 'Restaurants', 'All restaurants are active');

    // Check for tables without restaurants
    const tablesData = await supabaseGet('/rest/v1/tables?limit=50&select=id,restaurant_id');
    if (Array.isArray(tablesData)) {
      const tableRestaurantIds = new Set(tablesData.map(t => t.restaurant_id));
      const restaurantIds = new Set(restaurants.map(r => r.id));
      let orphanedTables = 0;
      for (const tid of tableRestaurantIds) {
        if (!restaurantIds.has(tid)) orphanedTables++;
      }
      if (orphanedTables > 0) log('WARN', 'Restaurants', orphanedTables + ' tables reference non-existent restaurants');
      else log('OK', 'Restaurants', 'All tables have valid restaurant references');
    }

    // Check for menu items without categories
    const menuItems = await supabaseGet('/rest/v1/menu_items?limit=50&select=id,restaurant_id,category_id,name');
    if (Array.isArray(menuItems)) {
      let noCategory = 0, noName = 0;
      for (const item of menuItems) {
        if (!item.category_id) noCategory++;
        if (!item.name) noName++;
      }
      if (noCategory > 0) log('WARN', 'Restaurants', noCategory + ' menu items without category');
      if (noName > 0) log('WARN', 'Restaurants', noName + ' menu items without name');
    }
  } else {
    log('ERROR', 'Restaurants', 'Could not fetch restaurants');
  }

  // 5. RESERVATIONS
  console.log('\n📅 5. RESERVATIONS — AUDIT');
  const reservations = await supabaseGet('/rest/v1/reservations?limit=50&select=id,restaurant_id,user_id,status,guest_count,created_at');
  if (Array.isArray(reservations)) {
    log('OK', 'Reservations', reservations.length + ' reservations (sample)');
    let pending = 0, confirmed = 0, cancelled = 0, noStatus = 0;
    for (const r of reservations) {
      if (!r.status) noStatus++;
      else if (r.status === 'pending') pending++;
      else if (r.status === 'confirmed') confirmed++;
      else if (r.status === 'cancelled') cancelled++;
    }
    log('OK', 'Reservations', 'Status breakdown: ' + confirmed + ' confirmed, ' + pending + ' pending, ' + cancelled + ' cancelled');
    if (noStatus > 0) log('WARN', 'Reservations', noStatus + ' reservations with no status');
  } else {
    log('WARN', 'Reservations', 'Could not fetch reservations: ' + (reservations.message || JSON.stringify(reservations).substring(0, 100)));
  }

  // 6. PAYMENTS
  console.log('\n💳 6. PAYMENTS — AUDIT');
  const payments = await supabaseGet('/rest/v1/payments?limit=50&select=*');
  if (Array.isArray(payments)) {
    if (payments.length === 0) {
      log('WARN', 'Payments', 'Table exists but is empty (0 payments)');
    } else {
      log('OK', 'Payments', payments.length + ' payments (sample)');
    }
  } else {
    log('WARN', 'Payments', 'Could not fetch payments: ' + (payments.message || ''));
  }

  // 7. INVENTORY
  console.log('\n📦 7. INVENTORY — AUDIT');
  const inventory = await supabaseGet('/rest/v1/stock_levels?limit=50&select=*');
  if (Array.isArray(inventory)) {
    if (inventory.length === 0) {
      log('WARN', 'Inventory', 'Table exists but is empty (0 stock levels)');
    } else {
      log('OK', 'Inventory', inventory.length + ' stock level records (sample)');
    }
  } else {
    log('WARN', 'Inventory', 'Could not fetch stock levels: ' + (inventory.message || ''));
  }

  // 8. REVIEWS
  console.log('\n⭐ 8. REVIEWS — AUDIT');
  const reviews = await supabaseGet('/rest/v1/reviews?limit=50&select=*');
  if (Array.isArray(reviews)) {
    if (reviews.length === 0) {
      log('WARN', 'Reviews', 'Table exists but is empty (0 reviews)');
    } else {
      log('OK', 'Reviews', reviews.length + ' reviews (sample)');
    }
  } else {
    log('WARN', 'Reviews', 'Could not fetch reviews: ' + (reviews.message || ''));
  }

  // 9. LOYALTY
  console.log('\n🏆 9. LOYALTY — AUDIT');
  const loyalty = await supabaseGet('/rest/v1/loyalty_points?limit=50&select=id,user_id,points');
  if (Array.isArray(loyalty)) {
    log('OK', 'Loyalty', loyalty.length + ' loyalty records (sample)');
    let zero = 0, negative = 0;
    for (const l of loyalty) {
      if (l.points < 0) negative++;
      if (l.points === 0) zero++;
    }
    if (negative > 0) log('ERROR', 'Loyalty', negative + ' users with negative points');
    if (zero > 0) log('WARN', 'Loyalty', zero + ' users with zero points');
  } else {
    log('WARN', 'Loyalty', 'Could not fetch loyalty: ' + (loyalty.message || ''));
  }

  // 10. NOTIFICATIONS
  console.log('\n🔔 10. NOTIFICATIONS — AUDIT');
  const notifications = await supabaseGet('/rest/v1/notifications?limit=50&select=id,user_id,type,title,read,created_at');
  if (Array.isArray(notifications)) {
    if (notifications.length === 0) {
      log('WARN', 'Notifications', 'Table exists but is empty (0 notifications)');
    } else {
      log('OK', 'Notifications', notifications.length + ' notifications (sample)');
      let unread = 0;
      for (const n of notifications) {
        if (!n.read) unread++;
      }
      if (unread > 0) log('INFO', 'Notifications', unread + ' unread notifications');
    }
  } else {
    log('WARN', 'Notifications', 'Could not fetch notifications: ' + (notifications.message || ''));
  }

  // 11. SUBSCRIPTIONS
  console.log('\n💰 11. SUBSCRIPTIONS — AUDIT');
  const subscriptions = await supabaseGet('/rest/v1/subscription_plans?limit=50&select=id,name,price_monthly,is_active');
  if (Array.isArray(subscriptions)) {
    log('OK', 'Subscriptions', subscriptions.length + ' subscription plans');
    let active = 0, inactive = 0, noPrice = 0;
    for (const s of subscriptions) {
      if (s.is_active) active++;
      else inactive++;
      if (!s.price_monthly && s.price_monthly !== 0) noPrice++;
    }
    log('OK', 'Subscriptions', active + ' active plans, ' + inactive + ' inactive');
    if (noPrice > 0) log('WARN', 'Subscriptions', noPrice + ' plans without monthly price');
  } else {
    log('WARN', 'Subscriptions', 'Could not fetch subscription plans: ' + (subscriptions.message || ''));
  }

  // 12. STAFF
  console.log('\n👥 12. STAFF — AUDIT');
  const staff = await supabaseGet('/rest/v1/restaurant_staff?limit=50&select=*');
  if (Array.isArray(staff)) {
    if (staff.length === 0) {
      log('WARN', 'Staff', 'Table exists but is empty (0 staff records)');
    } else {
      log('OK', 'Staff', staff.length + ' staff records (sample)');
    }
  } else {
    log('WARN', 'Staff', 'Could not fetch staff: ' + (staff.message || ''));
  }

  // 13. WAITLIST
  console.log('\n📋 13. WAITLIST — AUDIT');
  const waitlist = await supabaseGet('/rest/v1/waitlist?limit=50&select=*');
  if (Array.isArray(waitlist)) {
    if (waitlist.length === 0) {
      log('WARN', 'Waitlist', 'Table exists but is empty (0 waitlist entries)');
    } else {
      log('OK', 'Waitlist', waitlist.length + ' waitlist entries (sample)');
    }
  } else {
    log('WARN', 'Waitlist', 'Could not fetch waitlist: ' + (waitlist.message || ''));
  }

  // 14. STORAGE BUCKETS
  console.log('\n📁 14. STORAGE BUCKETS');
  try {
    const buckets = await supabaseGet('/storage/v1/bucket');
    if (Array.isArray(buckets)) {
      log('OK', 'Storage', buckets.length + ' buckets found');
      for (const b of buckets) {
        log('OK', 'Storage', b.name + ' (' + (b.public ? 'public' : 'private') + ')');
      }
    } else {
      log('ERROR', 'Storage', 'Could not list buckets');
    }
  } catch(e) {
    log('ERROR', 'Storage', 'Storage API error: ' + e.message);
  }

  // 15. CHECK SPECIFIC USER DATA (slablaykon)
  console.log('\n👤 15. YOUR ACCOUNT DATA (slablaykon@gmail.com)');
  
  // Profile check
  const myProfile = await supabaseGet('/rest/v1/profiles?id=eq.' + userId);
  if (Array.isArray(myProfile) && myProfile.length > 0) {
    const p = myProfile[0];
    log('OK', 'Account', 'Profile found');
    log('OK', 'Account', 'Name: ' + p.full_name);
    log('OK', 'Account', 'Email: ' + p.email);
    if (!p.phone_number) log('WARN', 'Account', 'Phone number missing');
    if (!p.address) log('WARN', 'Account', 'Address missing');
    if (!p.avatar_url) log('WARN', 'Account', 'Avatar not set');
  }

  // My restaurants
  const myRestaurants = await supabaseGet('/rest/v1/restaurants?owner_id=eq.' + userId + '&select=id,name,status');
  if (Array.isArray(myRestaurants)) {
    log('OK', 'Account', myRestaurants.length + ' owned restaurants');
    for (const r of myRestaurants) {
      log('OK', 'Account', '  ' + r.name + ' (' + (r.status || 'no status') + ')');
    }
  }

  // My reservations
  const myReservations = await supabaseGet('/rest/v1/reservations?user_id=eq.' + userId);
  if (Array.isArray(myReservations)) {
    log('OK', 'Account', myReservations.length + ' reservations');
  }

  // My loyalty
  const myLoyalty = await supabaseGet('/rest/v1/loyalty_points?user_id=eq.' + userId);
  if (Array.isArray(myLoyalty) && myLoyalty.length > 0) {
    log('OK', 'Account', 'Loyalty points: ' + myLoyalty[0].points);
  } else {
    log('WARN', 'Account', 'No loyalty record found');
  }

  // My favorites
  const myFavorites = await supabaseGet('/rest/v1/user_favorites?user_id=eq.' + userId);
  if (Array.isArray(myFavorites)) {
    log('OK', 'Account', myFavorites.length + ' favorite restaurants');
  }

  // FINAL SUMMARY
  console.log('\n╔══════════════════════════════════════════════════════════════╗');
  console.log('║                      DIAGNOSTIC SUMMARY                       ║');
  console.log('╠══════════════════════════════════════════════════════════════╣');
  console.log('║  Total Checks: ' + totalChecks.toString().padEnd(44) + '║');
  console.log('║  Errors:       ' + totalErrors.toString().padEnd(44) + '║');
  console.log('║  Warnings:     ' + totalWarnings.toString().padEnd(44) + '║');
  console.log('║  Passed:       ' + (totalChecks - totalErrors - totalWarnings).toString().padEnd(44) + '║');
  console.log('╠══════════════════════════════════════════════════════════════╣');
  
  if (totalErrors > 0) {
    console.log('║  ❌ ERRORS DETECTED — Review below                            ║');
  } else if (totalWarnings > 0) {
    console.log('║  ⚠️  No errors, but warnings present                            ║');
  } else {
    console.log('║  ✅ ALL SYSTEMS HEALTHY                                        ║');
  }
  console.log('╚══════════════════════════════════════════════════════════════╝');

  // Print errors and warnings
  const issues = report.filter(r => r.level === 'ERROR' || r.level === 'WARN');
  if (issues.length > 0) {
    console.log('\n📋 DETAILED ISSUES:');
    for (const issue of issues) {
      const icon = issue.level === 'ERROR' ? '❌' : '⚠️';
      console.log('  ' + icon + ' [' + issue.category + '] ' + issue.message + (issue.details ? ' — ' + issue.details : ''));
    }
  }
}

runDiagnostics().catch(err => {
  console.error('Diagnostic failed:', err.message);
  console.error(err.stack);
});
