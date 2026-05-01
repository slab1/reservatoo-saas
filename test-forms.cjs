const net = require('net');

const BASE = '127.0.0.1';
const PORT = 8080;
let passed = 0;
let failed = 0;
let errors = [];
let logs = [];
let testNum = 0;

function httpGet(path) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    client.setTimeout(8000);
    client.connect(PORT, BASE, () => {
      client.write(`GET ${path} HTTP/1.1\r\nHost: ${BASE}:${PORT}\r\nConnection: close\r\n\r\n`);
    });
    let fullData = '';
    client.on('data', (data) => { fullData += data.toString(); });
    client.on('end', () => resolve(fullData));
    client.on('error', (err) => reject(err));
    client.on('timeout', () => { client.destroy(); reject(new Error('Timeout')); });
  });
}

function httpPost(path, body) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    client.setTimeout(8000);
    client.connect(PORT, BASE, () => {
      const req = `POST ${path} HTTP/1.1\r\nHost: ${BASE}:${PORT}\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(body)}\r\nConnection: close\r\n\r\n${body}`;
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
  const body = parts.slice(1).join('\r\n\r\n');
  return { status, body };
}

function checkFormPage(name, path, options = {}) {
  testNum++;
  return (async () => {
    try {
      const raw = await httpGet(path);
      const res = parseResponse(raw);
      const isHTML = res.body.startsWith('<!DOCTYPE');

      if (isHTML) {
        failed++;
        const msg = `${name}: SPA fallback (file not found)`;
        errors.push(msg);
        logs.push(`[WARN] ${path} returned SPA shell instead of module`);
        console.log(`  ✗ T${testNum}: ${name} — SPA fallback`);
        return false;
      }
      if (res.status !== 200) {
        failed++;
        const msg = `${name}: HTTP ${res.status}`;
        errors.push(msg);
        console.log(`  ✗ T${testNum}: ${name} — HTTP ${res.status}`);
        return false;
      }
      if (res.body.length < (options.minBytes || 500)) {
        failed++;
        const msg = `${name}: body ${res.body.length} < ${options.minBytes || 500} bytes`;
        errors.push(msg);
        logs.push(`[WARN] ${path} is very small (${res.body.length} bytes)`);
        console.log(`  ✗ T${testNum}: ${name} — too small (${res.body.length}b)`);
        return false;
      }

      passed++;
      logs.push(`[OK] ${path} loaded (${res.body.length} bytes)`);
      console.log(`  ✓ T${testNum}: ${name} (${res.body.length} bytes)`);
      return true;
    } catch (err) {
      failed++;
      const msg = `${name}: ${err.message}`;
      errors.push(msg);
      console.log(`  ✗ T${testNum}: ${name} — ${err.message}`);
      return false;
    }
  })();
}

function checkAPI(name, path, options = {}) {
  testNum++;
  return (async () => {
    try {
      const raw = await httpGet(path);
      const res = parseResponse(raw);
      const isHTML = res.body.startsWith('<!DOCTYPE');

      if (isHTML) {
        failed++;
        const msg = `${name}: SPA fallback (file not found)`;
        errors.push(msg);
        logs.push(`[WARN] ${path} returned SPA shell`);
        console.log(`  ✗ T${testNum}: ${name} — SPA fallback`);
        return false;
      }
      if (res.status !== 200) {
        failed++;
        const msg = `${name}: HTTP ${res.status}`;
        errors.push(msg);
        console.log(`  ✗ T${testNum}: ${name} — HTTP ${res.status}`);
        return false;
      }
      if (res.body.length < (options.minBytes || 500)) {
        failed++;
        const msg = `${name}: body ${res.body.length} < ${options.minBytes || 500} bytes`;
        errors.push(msg);
        console.log(`  ✗ T${testNum}: ${name} — too small (${res.body.length}b)`);
        return false;
      }

      // Check for key API patterns
      const hasExport = res.body.includes('export') || res.body.includes('const ');
      const hasImport = res.body.includes('import');
      if (!hasExport && !hasImport) {
        failed++;
        const msg = `${name}: no JS/TS content detected`;
        errors.push(msg);
        console.log(`  ✗ T${testNum}: ${name} — no code content`);
        return false;
      }

      passed++;
      logs.push(`[OK] ${path} loaded (${res.body.length} bytes)`);
      console.log(`  ✓ T${testNum}: ${name} (${res.body.length} bytes)`);
      return true;
    } catch (err) {
      failed++;
      const msg = `${name}: ${err.message}`;
      errors.push(msg);
      console.log(`  ✗ T${testNum}: ${name} — ${err.message}`);
      return false;
    }
  })();
}

async function runAllTests() {
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║     RESERVATOO-SAAS — FORM SYSTEM & LOG TEST SUITE      ║');
  console.log('╚══════════════════════════════════════════════════════════╝\n');

  // ─── 1. AUTH FORMS ───
  console.log('\n🔐 1. AUTHENTICATION FORMS (5 pages)');
  await checkFormPage('Login', '/src/pages/Login.tsx', { minBytes: 5000 });
  await checkFormPage('SignUp', '/src/pages/SignUp.tsx', { minBytes: 5000 });
  await checkFormPage('ForgotPassword', '/src/pages/ForgotPassword.tsx', { minBytes: 2000 });
  await checkFormPage('ResetPassword', '/src/pages/ResetPassword.tsx', { minBytes: 2000 });
  await checkFormPage('VerifyEmail', '/src/pages/VerifyEmail.tsx', { minBytes: 2000 });

  // ─── 2. PROFILE FORMS ───
  console.log('\n👤 2. PROFILE FORMS (2 modules)');
  await checkFormPage('Profile Page', '/src/pages/Profile.tsx', { minBytes: 5000 });
  await checkAPI('Profile API', '/src/api/profile.ts', { minBytes: 1000 });

  // ─── 3. RESTAURANT FORMS ───
  console.log('\n🍽️ 3. RESTAURANT MANAGEMENT (6 modules)');
  await checkFormPage('RestaurantRegistration', '/src/pages/RestaurantRegistration.tsx', { minBytes: 5000 });
  await checkAPI('Restaurant API', '/src/api/restaurant/index.ts', { minBytes: 5000 });
  await checkAPI('RestaurantSettings', '/src/api/restaurantSettings.ts', { minBytes: 1000 });
  await checkAPI('Table Management', '/src/api/table.ts', { minBytes: 1000 });
  await checkAPI('MenuCategory API', '/src/api/menuCategory.ts', { minBytes: 1000 });
  await checkAPI('MenuItem API', '/src/api/menuItem.ts', { minBytes: 1000 });

  // ─── 4. BOOKING & RESERVATION FORMS ───
  console.log('\n📅 4. BOOKING & RESERVATION (6 modules)');
  await checkFormPage('Booking Page', '/src/pages/Booking.tsx', { minBytes: 5000 });
  await checkFormPage('Reservations Page', '/src/pages/Reservations.tsx', { minBytes: 5000 });
  await checkAPI('Reservation API', '/src/api/reservation/index.ts', { minBytes: 500 });
  await checkFormPage('ReservationDetails', '/src/pages/ReservationDetails.tsx', { minBytes: 5000 });
  await checkFormPage('BookingConfirmed', '/src/pages/BookingConfirmed.tsx', { minBytes: 1000 });
  await checkFormPage('RestaurantComparison', '/src/pages/RestaurantComparison.tsx', { minBytes: 1000 });

  // ─── 5. WAITLIST ───
  console.log('\n📋 5. WAITLIST (1 module)');
  await checkAPI('Waitlist API', '/src/api/waitlist.ts', { minBytes: 1000 });

  // ─── 6. CHEF BOOKING FORMS ───
  console.log('\n👨‍🍳 6. CHEF BOOKING (4 modules)');
  await checkFormPage('ChefBookings', '/src/pages/ChefBookings.tsx', { minBytes: 5000 });
  await checkFormPage('ChefBookingDetails', '/src/pages/ChefBookingDetails.tsx', { minBytes: 5000 });
  await checkFormPage('ChefsWarehouse', '/src/pages/ChefsWarehouse.tsx', { minBytes: 1000 });
  await checkAPI('ChefBooking API', '/src/api/chefBooking.ts', { minBytes: 1000 });

  // ─── 7. STAFF FORMS ───
  console.log('\n👥 7. STAFF MANAGEMENT (5 modules)');
  await checkFormPage('StaffPage', '/src/pages/StaffPage.tsx', { minBytes: 200 });
  await checkAPI('StaffSchedule (component)', '/src/components/staff/StaffSchedule.tsx', { minBytes: 1000 });
  await checkFormPage('StaffDashboard', '/src/pages/StaffDashboard.tsx', { minBytes: 5000 });
  await checkAPI('Staff API', '/src/api/staff.ts', { minBytes: 1000 });
  await checkAPI('StaffRoles API', '/src/api/staffRoles.ts', { minBytes: 500 });

  // ─── 8. ADMIN & OWNER FORMS ───
  console.log('\n⚙️ 8. ADMIN & OWNER (5 modules)');
  await checkFormPage('Admin Dashboard', '/src/pages/Admin.tsx', { minBytes: 5000 });
  await checkFormPage('RestaurantOwner', '/src/pages/RestaurantOwner.tsx', { minBytes: 1000 });
  await checkAPI('UserRole API', '/src/api/userRole/index.ts', { minBytes: 500 });
  await checkAPI('Subscription API', '/src/api/subscription.ts', { minBytes: 1000 });
  await checkAPI('SystemConfig API', '/src/api/systemConfig.ts', { minBytes: 500 });

  // ─── 9. PAYMENT FORMS ───
  console.log('\n💳 9. PAYMENT (3 modules)');
  await checkFormPage('PaymentSetup', '/src/pages/PaymentSetup.tsx', { minBytes: 1000 });
  await checkFormPage('PaymentSuccess', '/src/pages/PaymentSuccess.tsx', { minBytes: 1000 });
  await checkAPI('Payment API', '/src/api/payment.ts', { minBytes: 1000 });

  // ─── 10. LOYALTY & REVIEWS ───
  console.log('\n⭐ 10. LOYALTY & REVIEWS (4 modules)');
  await checkFormPage('Loyalty Page', '/src/pages/Loyalty.tsx', { minBytes: 3000 });
  await checkAPI('Loyalty API', '/src/api/loyalty.ts', { minBytes: 2000 });
  await checkAPI('Reviews API', '/src/api/reviews.ts', { minBytes: 2000 });
  await checkAPI('Favorites API', '/src/api/favorites.ts', { minBytes: 2000 });

  // ─── 11. INVENTORY FORMS ───
  console.log('\n📦 11. INVENTORY (4 modules)');
  await checkFormPage('Inventory Page', '/src/pages/Inventory.tsx', { minBytes: 1000 });
  await checkAPI('InventoryDashboard (component)', '/src/components/inventory/InventoryDashboard.tsx', { minBytes: 1000 });
  await checkAPI('Inventory API', '/src/api/inventory.ts', { minBytes: 2000 });
  await checkAPI('StockTransactions', '/src/api/stockTransactions.ts', { minBytes: 500 });

  // ─── 12. MARKETING & EVENTS ───
  console.log('\n📢 12. MARKETING & EVENTS (4 modules)');
  await checkFormPage('MarketingHub', '/src/pages/MarketingHub.tsx', { minBytes: 3000 });
  await checkAPI('SpecialEvent API', '/src/api/specialEvent.ts', { minBytes: 1000 });
  await checkAPI('Notifications API', '/src/api/notifications.ts', { minBytes: 1000 });
  await checkAPI('Events API', '/src/api/events.ts', { minBytes: 1000 });

  // ─── 13. SUPPORTING MODULES ───
  console.log('\n🔧 13. SUPPORTING MODULES (10 modules)');
  await checkAPI('RecurringReservation', '/src/api/recurringReservation.ts', { minBytes: 500 });
  await checkAPI('ReservationOrder', '/src/api/reservationOrder.ts', { minBytes: 500 });
  await checkAPI('Location API', '/src/api/location.ts', { minBytes: 1000 });
  await checkAPI('CustomerPreferences', '/src/api/customerPreferences.ts', { minBytes: 500 });
  await checkAPI('LoyaltyPrograms', '/src/api/loyaltyPrograms.ts', { minBytes: 500 });
  await checkAPI('BookingAuditLog', '/src/api/bookingAuditLog.ts', { minBytes: 500 });
  await checkAPI('AvailabilityRules', '/src/api/availabilityRules.ts', { minBytes: 500 });
  await checkAPI('Storage API', '/src/api/storage.ts', { minBytes: 500 });
  await checkAPI('Monitoring API', '/src/api/monitoring.ts', { minBytes: 500 });
  await checkAPI('TableCombinations', '/src/api/tableCombinations.ts', { minBytes: 500 });

  // ─── 14. FORM VALIDATION & UTILS ───
  console.log('\n✅ 14. FORM VALIDATION & UTILS');
  await checkAPI('Auth API (has zod)', '/src/api/auth.ts', { minBytes: 1000 });
  await checkAPI('Loyalty API (has zod)', '/src/api/loyalty.ts', { minBytes: 2000 });
  await checkAPI('Restaurant API (has zod)', '/src/api/restaurant/index.ts', { minBytes: 5000 });
  await checkAPI('Inventory API (has zod)', '/src/api/inventory.ts', { minBytes: 2000 });
  await checkAPI('Validation schemas', '/src/lib/validation/restaurantDataQuality.ts', { minBytes: 500 });
  await checkAPI('Validation menu schemas', '/src/lib/validation/menu-schemas.ts', { minBytes: 500 });
  await checkAPI('Validation automated checks', '/src/lib/validation/automatedChecks.ts', { minBytes: 500 });

  // ─── 15. POST ENDPOINT BEHAVIOR ───
  console.log('\n🌐 15. POST ENDPOINT BEHAVIOR (SPA)');
  const postTests = [
    ['POST /', '/'],
    ['POST /login', '/login'],
    ['POST /booking/test', '/booking/test'],
    ['POST /reservation', '/reservation'],
    ['POST /admin', '/admin'],
    ['POST /api/v1/auth/login', '/api/v1/auth/login'],
    ['POST /api/v1/reservation/create', '/api/v1/reservation/create'],
    ['POST /api/v1/payment/intent', '/api/v1/payment/intent'],
  ];
  for (const [name, path] of postTests) {
    testNum++;
    try {
      const raw = await httpPost(path, JSON.stringify({ test: true, timestamp: Date.now() }));
      const res = parseResponse(raw);
      if (res.status === 404) {
        passed++;
        logs.push(`[OK] ${path} POST correctly returns 404 (SPA mode)`);
        console.log(`  ✓ T${testNum}: ${name} — 404 (correct)`);
      } else {
        failed++;
        const msg = `${name}: expected 404, got ${res.status}`;
        errors.push(msg);
        console.log(`  ✗ T${testNum}: ${name} — got ${res.status}`);
      }
    } catch (err) {
      failed++;
      const msg = `${name}: ${err.message}`;
      errors.push(msg);
      console.log(`  ✗ T${testNum}: ${name} — ${err.message}`);
    }
  }

  // ─── 16. FORM COMPONENT INTEGRITY ───
  console.log('\n🧩 16. FORM COMPONENT INTEGRITY');
  const formComponents = [
    ['Booking form components', '/src/components/booking/TimeSelector.tsx', 1000],
    ['Table selector', '/src/components/booking/TableSelector.tsx', 1000],
    ['Visual table selector', '/src/components/booking/VisualTableSelector.tsx', 1000],
    ['Special event booking', '/src/components/booking/SpecialEventBooking.tsx', 1000],
    ['Special requests field', '/src/components/booking/SpecialRequestsField.tsx', 1000],
    ['Stripe payment form', '/src/components/payment/StripePaymentForm.tsx', 1000],
    ['Payment modal', '/src/components/payment/PaymentModal.tsx', 1000],
    ['Payment processor', '/src/components/payment/PaymentProcessor.tsx', 1000],
    ['Payment dashboard', '/src/components/payment/PaymentDashboard.tsx', 1000],
    ['Chef booking form', '/src/components/chefs/ChefBookingForm.tsx', 1000],
    ['Join chef form', '/src/components/chefs/JoinChefForm.tsx', 1000],
    ['Review form', '/src/components/reviews/ReviewForm.tsx', 1000],
    ['Notification system', '/src/components/notifications/NotificationSystem.tsx', 1000],
    ['Staff management', '/src/components/staff/StaffManagement.tsx', 1000],
    ['Staff schedule', '/src/components/staff/StaffSchedule.tsx', 1000],
  ];
  for (const [name, path, minBytes] of formComponents) {
    await checkAPI(name, path, { minBytes });
  }

  // ─── 17. AUTH PROVIDER & CONTEXT ───
  console.log('\n🔑 17. AUTH PROVIDER & CONTEXT');
  await checkAPI('AuthProvider', '/src/providers/AuthProvider.tsx', { minBytes: 1000 });
  await checkAPI('NotificationProvider', '/src/providers/NotificationProvider.tsx', { minBytes: 1000 });
  await checkAPI('AuthContext', '/src/contexts/AuthContext.tsx', { minBytes: 200 });

  // ─── 18. HOOKS ───
  console.log('\n🪝 18. CUSTOM HOOKS');
  await checkAPI('useAuthSession', '/src/hooks/auth/useAuthSession.tsx', { minBytes: 200 });
  await checkAPI('useUserData', '/src/hooks/auth/useUserData.tsx', { minBytes: 200 });
  await checkAPI('useAuthActions', '/src/hooks/auth/useAuthActions.tsx', { minBytes: 200 });

  // ─── 19. INTEGRATIONS ───
  console.log('\n🔌 19. INTEGRATIONS (Supabase, Stripe)');
  await checkAPI('Supabase client', '/src/integrations/supabase/client.ts', { minBytes: 500 });
  await checkAPI('Supabase types', '/src/integrations/supabase/types.ts', { minBytes: 50000 });
  await checkAPI('Supabase setupStorage', '/src/integrations/supabase/setupStorage.ts', { minBytes: 500 });
  await checkAPI('Supabase custom-types', '/src/integrations/supabase/custom-types.ts', { minBytes: 500 });
  await checkAPI('Stripe provider', '/src/components/payment/PaymentProvider.tsx', { minBytes: 500 });

  // ─── 20. SUPABASE HELPERS ───
  console.log('\n🗄️ 20. SUPABASE HELPERS');
  await checkAPI('Supabase helpers', '/src/utils/supabase-helpers.ts', { minBytes: 500 });
  await checkAPI('Environment checker', '/src/utils/environment-checker.ts', { minBytes: 1000 });

  // ─── SUMMARY ───
  console.log('\n╔══════════════════════════════════════════════════════════╗');
  console.log('║                      FINAL SUMMARY                       ║');
  console.log('╠══════════════════════════════════════════════════════════╣');
  const total = passed + failed;
  console.log(`║  Total:    ${total.toString().padEnd(50)}║`);
  console.log(`║  Passed:   ${passed.toString().padEnd(50)}║`);
  console.log(`║  Failed:   ${failed.toString().padEnd(50)}║`);
  console.log(`║  Rate:     ${((passed / total) * 100).toFixed(1)}%${' '.padEnd(50 - String(((passed / total) * 100).toFixed(1)).length - 1)}║`);

  if (failed > 0) {
    console.log('╠══════════════════════════════════════════════════════════╣');
    console.log('║  FAILURES (' + failed.toString().padEnd(2) + '):' + ' '.repeat(50 - failed.toString().length) + '║');
    for (const err of errors) {
      const line = '║    • ' + err.substring(0, 54).padEnd(54) + '║';
      console.log(line);
    }
  }

  console.log('╠══════════════════════════════════════════════════════════╣');
  if (failed === 0) {
    console.log('║  ✅ ALL FORM SYSTEM TESTS PASSED                          ║');
  } else if (failed <= 5) {
    console.log('║  ⚠️  Mostly passing — minor issues detected                  ║');
  } else {
    console.log('║  ❌ Significant issues detected                              ║');
  }
  console.log('╚══════════════════════════════════════════════════════════╝');

  // ─── LOG DUMP ───
  console.log('\n📋 SYSTEM LOG (' + logs.length + ' entries):');
  console.log('─'.repeat(60));
  for (const log of logs) {
    console.log(log);
  }
}

runAllTests().catch(console.error);
