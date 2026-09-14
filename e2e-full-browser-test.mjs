import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE = 'http://localhost:8080';
const EXEC = 'C:\\Users\\slabl\\AppData\\Local\\ms-playwright\\chromium-1234\\chrome-win64\\chrome.exe';
const OUT_DIR = path.join(process.cwd(), 'e2e-screenshots');
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, {recursive:true});

console.log('=== Reservatoo SaaS Full Web-Browser E2E ===');
console.log(`BASE: ${BASE}`);
console.log(`EXEC: ${EXEC}`);
console.log(`OUT: ${OUT_DIR}`);
console.log(`Time: ${new Date().toISOString()}`);

const networkLog = [];
const consoleLog = [];
const errors42501 = [];
const errors401 = [];

async function screenshotWithTimeout(page, file, timeout=10000){
  try {
    // workaround: set timeout 10000 explicitly
    await page.screenshot({ path: file, fullPage: true, timeout: timeout });
    console.log(`✓ Screenshot saved: ${file}`);
    return true;
  } catch(e){
    console.log(`⚠ Screenshot timeout/failed for ${file}: ${e.message}`);
    try {
      // fallback: viewport only, shorter timeout
      await page.screenshot({ path: file, timeout: 5000 });
      console.log(`✓ Fallback screenshot saved: ${file}`);
      return true;
    } catch(e2){
      console.log(`✗ Fallback also failed: ${e2.message}`);
      return false;
    }
  }
}

async function run(){
  const browser = await chromium.launch({
    executablePath: EXEC,
    headless: true,
    args: ['--no-sandbox','--disable-setuid-sandbox']
  });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36'
  });
  const page = await context.newPage();

  // Capture network
  page.on('response', async (resp)=>{
    const url = resp.url();
    const status = resp.status();
    const entry = { url, status, method: resp.request().method() };
    networkLog.push(entry);
    if(status===401){
      errors401.push(entry);
      console.log(`[401] ${resp.request().method()} ${url} -> ${status}`);
    }
    if(url.includes('get_available_tables') || url.includes('rest/v1/rpc')){
      console.log(`[RPC] ${resp.request().method()} ${url} -> ${status}`);
      try{
        const body = await resp.text();
        if(body.includes('42501') || body.includes('permission denied')){
          console.log(`  ↳ 42501 permission denied body: ${body.slice(0,400)}`);
          errors42501.push({url, status, body: body.slice(0,1000)});
        } else if(status>=400){
          console.log(`  ↳ body: ${body.slice(0,400)}`);
        }
      }catch(e){}
    }
  });
  page.on('console', msg=>{
    const t = msg.type();
    const txt = msg.text();
    consoleLog.push(`[${t}] ${txt}`);
    if(txt.includes('42501') || txt.includes('permission denied')){
      console.log(`[CONSOLE 42501] ${txt}`);
      errors42501.push({console: txt});
    }
    if(txt.includes('401') || txt.includes('Unauthorized')){
      // console 401
    }
  });
  page.on('pageerror', err=>{
    console.log(`[PAGEERROR] ${err.message}`);
  });

  const report = { steps: [] };

  // Step 1: Navigate to /
  console.log('\n--- STEP 1: GET / ---');
  const start1 = Date.now();
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForTimeout(2500); // JS heavy
  // Wait for H1
  try{
    await page.waitForSelector('h1', { timeout: 8000 });
  }catch(e){ console.log('h1 wait timeout', e.message); }
  const title = await page.title();
  console.log(`Title: ${title}`);
  const h1Text = await page.evaluate(()=>{
    const h1s = Array.from(document.querySelectorAll('h1')).map(h=>h.innerText.trim());
    return h1s;
  });
  console.log(`H1s: ${JSON.stringify(h1Text)}`);
  const heroFound = h1Text.some(t=> t.includes('Find your perfect table'));
  console.log(`Hero H1 'Find your perfect table': ${heroFound ? '✓ FOUND' : '✗ NOT FOUND'} - actual: ${h1Text.join(' | ')}`);
  // Also check alternative: "Find your perfect table for any occasion"
  const fullH1 = h1Text.join(' ');
  const h1Ok = fullH1.includes('Find your perfect table');
  
  const html = await page.content();
  // check for DNS vs 401
  const hasBrowseRestaurants = html.includes('Browse All Restaurants');
  console.log(`Browse All Restaurants button: ${hasBrowseRestaurants}`);

  const discovCheck = h1Ok ? 'PASS' : 'FAIL';
  await screenshotWithTimeout(page, path.join(OUT_DIR, '01-home.png'), 10000);
  report.steps.push({ step: 'GET /', title, h1s: h1Text, h1Ok, duration: Date.now()-start1, screenshot: 'e2e-screenshots/01-home.png', htmlSnippet: html.slice(0,500) });

  // Step 2: /restaurants
  console.log('\n--- STEP 2: GET /restaurants ---');
  const start2 = Date.now();
  await page.goto(BASE + '/restaurants', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForTimeout(3000);
  try{
    await page.waitForSelector('h1, h2', { timeout: 8000 });
  }catch(e){}
  const restaurantsTitle = await page.title();
  console.log(`Title: ${restaurantsTitle}`);
  const bodyText = await page.evaluate(()=> document.body.innerText.slice(0,8000));
  console.log(`Body text excerpt (first 2000 chars):\n${bodyText.slice(0,2000)}`);
  
  const checks = {
    discoverRestaurants: bodyText.includes('Discover Restaurants') || bodyText.includes('Discover'),
    trendingNow: bodyText.includes('Trending Now'),
    dailyGrind: bodyText.includes('The Daily Grind') || bodyText.includes('Daily Grind'),
    theDailyGrindCafe: bodyText.includes('The Daily Grind Cafe')
  };
  console.log('Checks:', checks);
  // Also evaluate via DOM
  const html2 = await page.content();
  const has401Real = errors401.length>0;
  console.log(`401s captured so far: ${errors401.length}`);
  if(errors401.length>0){
    console.log(`First 401: ${JSON.stringify(errors401[0])}`);
    console.log(`401s are REAL 401 Unauthorized (not DNS) -> PASS (DNS unblocked)`);
  } else {
    console.log(`No 401s captured - may be no auth required or cached`);
  }
  // Check network log for DNS failures vs real 401
  const failedRequests = networkLog.filter(r=> r.status===0 || r.status=== -1);
  console.log(`Failed (status 0) requests: ${failedRequests.length}`);

  await screenshotWithTimeout(page, path.join(OUT_DIR, '02-restaurants.png'), 10000);
  report.steps.push({ step: 'GET /restaurants', title: restaurantsTitle, bodyChecks: checks, '401Count': errors401.length, duration: Date.now()-start2, screenshot: 'e2e-screenshots/02-restaurants.png' });

  // Step 3: /login form
  console.log('\n--- STEP 3: GET /login ---');
  const start3 = Date.now();
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForTimeout(2500);
  try{ await page.waitForSelector('form', { timeout: 8000 }); }catch(e){ console.log('form wait timeout', e.message);}
  const loginHtml = await page.content();
  const loginText = await page.evaluate(()=> document.body.innerText.slice(0,4000));
  console.log(`Login body excerpt:\n${loginText.slice(0,2000)}`);
  
  // Check form fields
  const hasEmail = await page.evaluate(()=>{
    return !!document.querySelector("input[type='email']") || !!document.querySelector("input[name='email']") || !!document.querySelector("input[placeholder*='Email' i]") || document.body.innerHTML.includes('type="email"');
  });
  const hasPassword = await page.evaluate(()=>{
    return !!document.querySelector("input[type='password']");
  });
  const hasSubmit = await page.evaluate(()=>{
    const btns = Array.from(document.querySelectorAll('button'));
    return btns.map(b=>b.innerText.trim()).join(' | ');
  });
  console.log(`Login form - email: ${hasEmail}, password: ${hasPassword}, buttons: ${hasSubmit}`);
  const formCorrect = hasEmail && hasPassword;
  console.log(`Login form correct: ${formCorrect ? '✓ PASS' : '✗ FAIL'}`);

  // Try filling form (not submitting real login)
  try{
    const emailInput = page.locator("input[type='email']").first();
    const passInput = page.locator("input[type='password']").first();
    if(await emailInput.count()>0){
      await emailInput.fill('test@reservatoo.test', { timeout: 5000 });
      console.log('✓ Filled email');
    }
    if(await passInput.count()>0){
      await passInput.fill('TestPassword123!', { timeout: 5000 });
      console.log('✓ Filled password');
    }
    // Don't submit, just check values
    const emailVal = await page.evaluate(()=> {
      const el=document.querySelector("input[type='email']");
      return el ? el.value : null;
    });
    console.log(`Email value after fill: ${emailVal}`);
  }catch(e){ console.log(`Fill error: ${e.message}`); }

  await screenshotWithTimeout(page, path.join(OUT_DIR, '03-login.png'), 10000);
  // Also screenshot after fill
  await screenshotWithTimeout(page, path.join(OUT_DIR, '03-login-filled.png'), 10000);
  report.steps.push({ step: 'GET /login', hasEmail, hasPassword, buttons: hasSubmit, formCorrect, duration: Date.now()-start3, screenshots: ['e2e-screenshots/03-login.png','e2e-screenshots/03-login-filled.png'] });

  // Step 4: Booking flow - restaurant link -> book button
  console.log('\n--- STEP 4: Booking Flow ---');
  const start4 = Date.now();
  // Go back to /restaurants to find a restaurant
  await page.goto(BASE + '/restaurants', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForTimeout(3000);
  // Try to find restaurant links
  const restaurantLinks = await page.evaluate(()=>{
    const links = Array.from(document.querySelectorAll('a[href*="/restaurants/"]'));
    return links.map(a=> ({ href: a.getAttribute('href'), text: a.innerText.trim().slice(0,100) })).filter(l=> l.href && !l.href.includes('compare') && !l.href.includes('featured') && !l.href.includes('nearby') && !l.href.includes('enhanced'));
  });
  console.log(`Found ${restaurantLinks.length} restaurant links:`, JSON.stringify(restaurantLinks.slice(0,5), null, 2));

  // Also try clicking RestaurantCard
  let restaurantHref = null;
  if(restaurantLinks.length>0){
    restaurantHref = restaurantLinks[0].href;
    console.log(`Using first restaurant: ${restaurantHref}`);
  } else {
    // fallback: try to search for any card
    const cards = await page.evaluate(()=>{
      return document.body.innerHTML.slice(0,5000);
    });
    console.log(`No restaurant links found, HTML snippet: ${cards.slice(0,2000)}`);
  }

  if(restaurantHref){
    // Navigate to restaurant details
    if(!restaurantHref.startsWith('http')){
      const fullUrl = restaurantHref.startsWith('/') ? BASE + restaurantHref : BASE + '/' + restaurantHref;
      console.log(`Navigating to restaurant details: ${fullUrl}`);
      await page.goto(fullUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
      await page.waitForTimeout(3000);
      try{ await page.waitForSelector('h1', { timeout: 8000 }); }catch(e){}
      const restTitle = await page.title();
      console.log(`Restaurant details title: ${restTitle}`);
      const restBody = await page.evaluate(()=> document.body.innerText.slice(0,4000));
      console.log(`Restaurant details excerpt:\n${restBody.slice(0,2000)}`);
      await screenshotWithTimeout(page, path.join(OUT_DIR, '04-restaurant-details.png'), 10000);
      
      // Look for Book button / Reserve
      const bookButtons = await page.evaluate(()=>{
        const btns = Array.from(document.querySelectorAll('a, button'));
        return btns.map(b=> ({ tag: b.tagName, text: b.innerText.trim().slice(0,80), href: b.getAttribute('href'), aria: b.getAttribute('aria-label') }))
                   .filter(b=> b.text && (b.text.toLowerCase().includes('book') || b.text.toLowerCase().includes('reserve') || b.text.toLowerCase().includes('table')));
      });
      console.log(`Book/Reserve buttons found: ${JSON.stringify(bookButtons.slice(0,10), null, 2)}`);

      // Try to find link to /booking/
      const bookingLinks = await page.evaluate(()=>{
        const links = Array.from(document.querySelectorAll('a[href*="/booking/"]'));
        return links.map(a=> ({ href: a.getAttribute('href'), text: a.innerText.trim() }));
      });
      console.log(`Booking links: ${JSON.stringify(bookingLinks, null, 2)}`);

      let bookingUrl = null;
      if(bookingLinks.length>0){
        bookingUrl = bookingLinks[0].href;
      } else if(bookButtons.length>0){
        // try clicking first book button
        const firstBook = bookButtons[0];
        console.log(`Attempting click on: ${firstBook.text}`);
        try{
          // find element and click
          const clicked = await page.evaluate((txt)=>{
            const btns = Array.from(document.querySelectorAll('a, button'));
            const target = btns.find(b=> b.innerText.trim().toLowerCase().includes(txt.toLowerCase().slice(0,10)));
            if(target){ target.click(); return true; }
            return false;
          }, firstBook.text);
          console.log(`Click via evaluate: ${clicked}`);
          await page.waitForTimeout(3000);
          // Check if navigated
          console.log(`After click URL: ${page.url()}`);
          if(page.url().includes('/booking')){
            bookingUrl = page.url().replace(BASE,'');
          }
        }catch(e){ console.log(`Click error: ${e.message}`);}
      }

      if(bookingUrl && !bookingUrl.startsWith('http')){
        const fullBooking = bookingUrl.startsWith('/') ? BASE + bookingUrl : BASE + '/' + bookingUrl;
        if(!page.url().includes('/booking')){
          console.log(`Navigating to booking: ${fullBooking}`);
          await page.goto(fullBooking, { waitUntil: 'domcontentloaded', timeout: 15000 });
          await page.waitForTimeout(3000);
        }
      } else if(!bookingUrl && !page.url().includes('/booking')){
        // try direct: extract restaurant id from url
        const idMatch = page.url().match(/\/restaurants\/([^\/\?#]+)/);
        if(idMatch){
          const rid = idMatch[1];
          console.log(`Trying direct booking URL for id: ${rid}`);
          await page.goto(BASE + `/booking/${rid}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
          await page.waitForTimeout(3000);
        }
      }

      console.log(`Final booking URL: ${page.url()}`);
      const bookingBody = await page.evaluate(()=> document.body.innerText.slice(0,6000));
      console.log(`Booking page excerpt:\n${bookingBody.slice(0,3000)}`);
      await screenshotWithTimeout(page, path.join(OUT_DIR, '05-booking.png'), 10000);

      // Check for get_available_tables RLS error
      // Interact with booking form to trigger get_available_tables
      // Look for date picker, time selector, etc.
      const triggers = await page.evaluate(()=>{
        const els = Array.from(document.querySelectorAll('button, input, select'));
        return els.map(e=> ({ tag: e.tagName, type: e.getAttribute('type'), text: e.innerText?.trim().slice(0,50) || e.getAttribute('placeholder') || e.getAttribute('aria-label'), name: e.getAttribute('name') })).slice(0,30);
      });
      console.log(`Booking form elements: ${JSON.stringify(triggers.slice(0,20), null, 2)}`);
      
      // Try to trigger table search: look for any button with "Search" or "Check" or "Find"
      const attemptRPC = await page.evaluate(async()=>{
        // Try direct supabase RPC call via fetch to see RLS error
        try{
          const supabaseUrl = 'https://reewcfpjlnufktvahtii.supabase.co';
          const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlZXdjZnBqbG51Zmt0dmFodGlpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDIwNzQxNTUsImV4cCI6MjA1NzY1MDE1NX0.nr7hXeKEvsVSi0qvQjb1_0SZz8Lx0JyHRbwTdcrVCcY';
          // Try calling get_available_tables directly
          const res = await fetch(`${supabaseUrl}/rest/v1/rpc/get_available_tables`, {
            method: 'POST',
            headers: {
              'apikey': anonKey,
              'Authorization': `Bearer ${anonKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              p_restaurant_id: '00000000-0000-0000-0000-000000000000',
              p_date: '2026-09-03',
              p_time: '19:00',
              p_party_size: 2
            })
          });
          const txt = await res.text();
          return { status: res.status, body: txt.slice(0,1000), headers: Object.fromEntries(res.headers.entries()) };
        }catch(e){ return { error: e.message }; }
      });
      console.log(`Direct RPC get_available_tables test: ${JSON.stringify(attemptRPC, null, 2)}`);
      if(attemptRPC.body && (attemptRPC.body.includes('42501') || attemptRPC.body.includes('permission denied'))){
        console.log('✓ Confirmed 42501 permission denied on get_available_tables (RLS)');
        errors42501.push(attemptRPC);
      }

      // Also try via page's supabase client if available
      const clientRPC = await page.evaluate(async()=>{
        try{
          // Try to access supabase from window
          const w = window;
          // Try via supabase-js if loaded
          if(w.supabase){
            const r = await w.supabase.rpc('get_available_tables', { p_restaurant_id: '00000000-0000-0000-0000-000000000000', p_date: '2026-09-03', p_time: '19:00', p_party_size: 2 });
            return { data: r.data, error: r.error ? JSON.stringify(r.error).slice(0,800) : null };
          }
          return { noSupabase: true };
        }catch(e){ return { error: e.message }; }
      });
      console.log(`Window supabase RPC: ${JSON.stringify(clientRPC, null, 2)}`);

      report.steps.push({ step: 'Booking flow', restaurantHref, bookButtons, bookingLinks, bookingUrl: page.url(), bookingBodyExcerpt: bookingBody.slice(0,1000), directRPC: attemptRPC, duration: Date.now()-start4, screenshot: 'e2e-screenshots/05-booking.png' });
    } else {
      console.log('No restaurant links - skipping booking flow, but testing direct RPC');
      const attemptRPC2 = await page.evaluate(async()=>{
        try{
          const supabaseUrl = 'https://reewcfpjlnufktvahtii.supabase.co';
          const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlZXdjZnBqbG51Zmt0dmFodGlpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDIwNzQxNTUsImV4cCI6MjA1NzY1MDE1NX0.nr7hXeKEvsVSi0qvQjb1_0SZz8Lx0JyHRbwTdcrVCcY';
          const res = await fetch(`${supabaseUrl}/rest/v1/rpc/get_available_tables`, {
            method: 'POST',
            headers: { 'apikey': anonKey, 'Authorization': `Bearer ${anonKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ p_restaurant_id: '00000000-0000-0000-0000-000000000000', p_date: '2026-09-03', p_time: '19:00', p_party_size: 2 })
          });
          const txt = await res.text();
          return { status: res.status, body: txt.slice(0,1000) };
        }catch(e){ return { error: e.message }; }
      });
      console.log(`Direct RPC (no restaurant): ${JSON.stringify(attemptRPC2, null, 2)}`);
      if(attemptRPC2.body && attemptRPC2.body.includes('42501')) errors42501.push(attemptRPC2);
      report.steps.push({ step: 'Booking flow - no links', directRPC: attemptRPC2 });
    }
  } else {
    console.log('No restaurantHref - skipping booking details');
  }

  // Step 5: Check other pages quickly
  console.log('\n--- STEP 5: Extra checks ---');
  const extraPaths = ['/restaurants/featured', '/signup'];
  for(const p of extraPaths){
    try{
      await page.goto(BASE + p, { waitUntil: 'domcontentloaded', timeout: 10000 });
      await page.waitForTimeout(2000);
      console.log(`✓ ${p} -> ${page.url()} title: ${await page.title()}`);
    }catch(e){ console.log(`✗ ${p} failed: ${e.message}`); }
  }

  await screenshotWithTimeout(page, path.join(OUT_DIR, '06-extra.png'), 10000);

  // Generate summary
  console.log('\n=== NETWORK SUMMARY ===');
  console.log(`Total requests: ${networkLog.length}`);
  console.log(`401s: ${errors401.length}`);
  console.log(`42501s: ${errors42501.length}`);
  console.log('All network statuses:', [...new Set(networkLog.map(r=>r.status))].sort());
  const supabaseRequests = networkLog.filter(r=> r.url.includes('supabase.co'));
  console.log(`Supabase requests: ${supabaseRequests.length}`);
  supabaseRequests.slice(0,10).forEach(r=> console.log(`  ${r.method} ${r.url.slice(0,120)} -> ${r.status}`));

  // Check DNS vs 401: DNS failure would be status 0 or ERR_NAME_NOT_RESOLVED in console
  const dnsFailures = consoleLog.filter(l=> l.includes('ERR_NAME_NOT_RESOLVED') || l.includes('DNS') || l.includes('ENOTFOUND') || l.includes('getaddrinfo'));
  console.log(`DNS failures in console: ${dnsFailures.length}`);
  if(dnsFailures.length===0 && errors401.length>0){
    console.log('✓ DNS correctly resolved - 401s are real 401 Unauthorized, not DNS failures');
  } else if(dnsFailures.length>0){
    console.log('✗ DNS still failing');
  }

  // Save report
  const finalReport = {
    base: BASE,
    executablePath: EXEC,
    screenshotsDir: OUT_DIR,
    screenshots: fs.readdirSync(OUT_DIR).map(f=> path.join(OUT_DIR, f)),
    networkLog: networkLog.slice(0,50),
    consoleLog: consoleLog.slice(0,50),
    errors401,
    errors42501,
    dnsFailures,
    reportSteps: report.steps,
    summary: {
      home_H1_ok: report.steps[0]?.h1Ok,
      restaurants_discover: report.steps[1]?.bodyChecks?.discoverRestaurants,
      restaurants_trending: report.steps[1]?.bodyChecks?.trendingNow,
      restaurants_dailyGrind: report.steps[1]?.bodyChecks?.dailyGrind || report.steps[1]?.bodyChecks?.theDailyGrindCafe,
      login_form: report.steps[2]?.formCorrect,
      booking_42501: errors42501.length>0,
      dns_unblocked: dnsFailures.length===0,
      '401s_are_real': errors401.length>0 && dnsFailures.length===0
    },
    remainingRLS: errors42501.length>0 ? 'get_available_tables RLS: fix needed - anon role lacks EXECUTE or policy blocks unauthenticated. Grant: GRANT EXECUTE ON FUNCTION get_available_tables TO anon, authenticated; OR create RLS policy allowing anon to read tables for availability.' : 'No 42501 detected - may need authenticated test'
  };
  fs.writeFileSync(path.join(OUT_DIR, 'report.json'), JSON.stringify(finalReport, null, 2));
  console.log('\n=== FINAL REPORT ===');
  console.log(JSON.stringify(finalReport.summary, null, 2));
  console.log(`Screenshots saved in: ${OUT_DIR}`);
  console.log(`Report JSON: ${path.join(OUT_DIR, 'report.json')}`);

  await browser.close();
  console.log('\nDone.');
}

run().catch(e=>{
  console.error('Fatal:', e);
  process.exit(1);
});
