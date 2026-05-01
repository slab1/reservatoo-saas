const net = require('net');

const BASE = '127.0.0.1';
const PORT = 8080;
let passed = 0;
let failed = 0;
let errors = [];

function httpGet(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    client.setTimeout(5000);
    client.connect(PORT, BASE, () => {
      let req = `GET ${path} HTTP/1.1\r\nHost: ${BASE}:${PORT}\r\nConnection: close\r\n`;
      for (const [k, v] of Object.entries(headers)) {
        req += `${k}: ${v}\r\n`;
      }
      req += '\r\n';
      client.write(req);
    });
    let fullData = '';
    client.on('data', (data) => { fullData += data.toString(); });
    client.on('end', () => resolve(fullData));
    client.on('error', (err) => reject(err));
    client.on('timeout', () => { client.destroy(); reject(new Error('Timeout')); });
  });
}

function parseResponse(raw) {
  const parts = raw.split('\r\n\r\n');
  const headerLines = parts[0].split('\r\n');
  const statusMatch = headerLines[0].match(/HTTP\/1\.1 (\d{3})/);
  const status = statusMatch ? parseInt(statusMatch[1]) : 0;
  const headers = {};
  for (let i = 1; i < headerLines.length; i++) {
    const [key, ...valParts] = headerLines[i].split(': ');
    if (key) headers[key.toLowerCase()] = valParts.join(': ');
  }
  const body = parts.slice(1).join('\r\n\r\n');
  return { status, headers, body, raw };
}

async function test(name, path, checks = {}) {
  try {
    const raw = await httpGet(path, checks.headers || {});
    const res = parseResponse(raw);

    let ok = true;
    if (checks.status && res.status !== checks.status) {
      errors.push(`${name}: expected status ${checks.status}, got ${res.status}`);
      ok = false;
    }
    if (checks.minBody && res.body.length < checks.minBody) {
      errors.push(`${name}: body too small (${res.body.length} < ${checks.minBody})`);
      ok = false;
    }
    if (checks.contentType && !res.headers['content-type']?.includes(checks.contentType)) {
      errors.push(`${name}: wrong content-type: ${res.headers['content-type']}`);
      ok = false;
    }
    if (checks.contains && !res.body.includes(checks.contains)) {
      errors.push(`${name}: body missing "${checks.contains.substring(0, 40)}..."`);
      ok = false;
    }
    if (checks.notContains && res.body.includes(checks.notContains)) {
      errors.push(`${name}: body should NOT contain "${checks.notContains.substring(0, 40)}..."`);
      ok = false;
    }
    if (checks.hasHeader && !res.headers[checks.hasHeader.toLowerCase()]) {
      errors.push(`${name}: missing header: ${checks.hasHeader}`);
      ok = false;
    }

    if (ok) {
      passed++;
      console.log(`  ✓ ${name} (${res.status}, ${res.body.length} bytes)`);
    } else {
      failed++;
      console.log(`  ✗ ${name} (FAILED)`);
    }
  } catch (err) {
    failed++;
    errors.push(`${name}: ${err.message}`);
    console.log(`  ✗ ${name} (ERROR: ${err.message})`);
  }
}

async function runAllTests() {
  console.log('╔══════════════════════════════════════════════════════╗');
  console.log('║        RESERVATOO-SAAS - Comprehensive Test        ║');
  console.log('╚══════════════════════════════════════════════════════╝\n');

  // 1. Core SPA Shell
  console.log('\n📦 1. CORE SPA SHELL');
  await test('Homepage HTML', '/', {
    status: 200,
    minBody: 1000,
    contentType: 'text/html',
    contains: '<!DOCTYPE html>',
  });
  await test('Has React root div', '/', {
    contains: 'id="root"',
  });
  await test('Has Vite client script', '/', {
    contains: '/@vite/client',
  });
  await test('Has main.tsx entry', '/', {
    contains: '/src/main.tsx',
  });
  await test('Has CSP meta tag', '/', {
    contains: 'Content-Security-Policy',
  });
  await test('Has viewport meta', '/', {
    contains: 'viewport',
  });

  // 2. Vite Dev Server Assets
  console.log('\n⚡ 2. VITE DEV SERVER ASSETS');
  await test('Vite HMR client', '/@vite/client', {
    status: 200,
    minBody: 1000,
  });
  await test('React refresh', '/@react-refresh', {
    status: 200,
    minBody: 1000,
  });
  await test('React dep', '/node_modules/.vite/deps/react.js', {
    status: 200,
    minBody: 100,
  });
  await test('React DOM dep', '/node_modules/.vite/deps/react-dom_client.js', {
    status: 200,
    minBody: 100,
  });
  await test('React Router dep', '/node_modules/.vite/deps/react-router-dom.js', {
    status: 200,
    minBody: 100,
  });

  // 3. Source Modules
  console.log('\n📁 3. SOURCE MODULES');
  await test('main.tsx entry', '/src/main.tsx', {
    status: 200,
    minBody: 500,
    contains: 'createRoot',
  });
  await test('App.tsx router', '/src/App.tsx', {
    status: 200,
    minBody: 10000,
    contains: 'Route',
  });
  await test('Supabase client', '/src/integrations/supabase/client.ts', {
    status: 200,
    minBody: 100,
    contains: 'createClient',
  });
  await test('Supabase types', '/src/integrations/supabase/types.ts', {
    status: 200,
    minBody: 50000,
  });
  await test('Auth provider', '/src/providers/AuthProvider.tsx', {
    status: 200,
    minBody: 500,
    contains: 'Auth',
  });
  await test('API index', '/src/api/index.ts', {
    status: 200,
    minBody: 500,
    contains: 'export',
  });

  // 4. Page Components (lazy-loaded)
  console.log('\n📄 4. PAGE COMPONENTS');
  const pages = [
    ['Login page', '/src/pages/Login.tsx', 'login'],
    ['SignUp page', '/src/pages/SignUp.tsx', 'signup'],
    ['Home/Index page', '/src/pages/Index.tsx', 'Restaurant'],
    ['Admin page', '/src/pages/Admin.tsx', 'admin'],
    ['Profile page', '/src/pages/Profile.tsx', 'profile'],
    ['Restaurants page', '/src/pages/Restaurants.tsx', 'restaurant'],
    ['Booking page', '/src/pages/Booking.tsx', 'booking'],
    ['Reservations page', '/src/pages/Reservations.tsx', 'reservation'],
    ['Pricing page', '/src/pages/Pricing.tsx', 'Pricing'],
    ['NotFound page', '/src/pages/NotFound.tsx', 'NotFound'],
  ];
  for (const [name, path, keyword] of pages) {
    await test(name, path, {
      status: 200,
      minBody: 200,
      contains: keyword,
    });
  }

  // 5. API Modules
  console.log('\n🔌 5. API MODULES');
  const apiModules = [
    ['Auth API', '/src/api/auth.ts', 'login'],
    ['Restaurant API', '/src/api/restaurant/index.ts', 'restaurant'],
    ['Reservation API', '/src/api/reservation/index.ts', 'reservation'],
    ['Payment API', '/src/api/payment.ts', 'payment'],
    ['Loyalty API', '/src/api/loyalty.ts', 'loyalty'],
    ['Reviews API', '/src/api/reviews.ts', 'review'],
    ['Favorites API', '/src/api/favorites.ts', 'favorite'],
    ['Staff API', '/src/api/staff.ts', 'staff'],
    ['Inventory API', '/src/api/inventory.ts', 'inventory'],
    ['Notifications API', '/src/api/notifications.ts', 'notification'],
  ];
  for (const [name, path, keyword] of apiModules) {
    await test(name, path, {
      status: 200,
      minBody: 200,
      contains: keyword,
    });
  }

  // 6. SPA Routing (all return index.html)
  console.log('\n🛣️  6. SPA ROUTE HANDLING');
  const spaRoutes = [
    '/', '/login', '/signup', '/admin', '/dashboard',
    '/profile', '/restaurants', '/pricing', '/help',
    '/booking/abc123', '/reservations', '/inventory',
    '/staff', '/chef-bookings', '/marketing-hub',
    '/api-docs', '/developer', '/terms', '/privacy',
  ];
  for (const route of spaRoutes) {
    await test(`SPA route: ${route}`, route, {
      status: 200,
      contentType: 'text/html',
    });
  }

  // 7. Non-existent routes (SPA fallback)
  console.log('\n❌ 7. 404 FALLBACK (SPA)');
  await test('Random nonexistent route', '/this-route-does-not-exist-12345', {
    status: 200,
    contentType: 'text/html',
    minBody: 1000,
  });

  // 8. Security Headers
  console.log('\n🔒 8. SECURITY HEADERS');
  await test('CSP meta tag in HTML', '/', {
    contains: 'Content-Security-Policy',
  });
  await test('X-Frame-Options meta', '/', {
    contains: 'X-Frame-Options',
  });

  // 9. CSS Loading
  console.log('\n🎨 9. CSS & STYLING');
  await test('Index CSS', '/src/index.css', {
    status: 200,
    minBody: 100,
  });
  await test('Tailwind base CSS', '/src/index.css', {
    contains: 'tailwind',
  });

  // 10. Environment Config
  console.log('\n⚙️  10. ENVIRONMENT & CONFIG');
  await test('Environment checker', '/src/utils/environment-checker.ts', {
    status: 200,
    minBody: 200,
    contains: 'environment',
  });
  await test('Vite config blocked', '/vite.config.ts', {
    status: 500,
  });

  // 11. Public Assets
  console.log('\n🖼️  11. PUBLIC ASSETS');
  await test('Favicon', '/favicon.ico', {
    status: 200,
  });
  await test('Robots.txt', '/robots.txt', {
    status: 200,
  });

  // Summary
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║                    TEST SUMMARY                      ║');
  console.log('╠══════════════════════════════════════════════════════╣');
  const total = passed + failed;
  console.log(`║  Total: ${total.toString().padEnd(46)}║`);
  console.log(`║  Passed: ${passed.toString().padEnd(45)}║`);
  console.log(`║  Failed: ${failed.toString().padEnd(45)}║`);
  console.log('╠══════════════════════════════════════════════════════╣');
  if (failed === 0) {
    console.log('║  Status: ALL TESTS PASSED ✓                          ║');
  } else {
    console.log('║  Status: SOME TESTS FAILED ✗                          ║');
    console.log('╠══════════════════════════════════════════════════════╣');
    console.log('║  Errors:                                              ║');
    for (const err of errors) {
      const line = `║  • ${err.substring(0, 50).padEnd(50)}║`;
      console.log(line);
    }
  }
  console.log('╚══════════════════════════════════════════════════════╝');
}

runAllTests().catch(console.error);
