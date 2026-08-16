/**
 * Test script to verify all systems fixes
 * Run with: node test_all_systems_fix.js
 */

const fs = require('fs');
const path = require('path');

console.log('=== ALL SYSTEMS FIX VERIFICATION ===\n');

let allPassed = true;

// Test 1: Check that advanced-cache-manager exports restaurantCache with getOrSet and clearByTag
console.log('Test 1: Checking advanced-cache-manager exports...');
try {
  const managerPath = path.join(__dirname, 'src/utils/advanced-cache-manager.ts');
  const managerContent = fs.readFileSync(managerPath, 'utf8');
  
  const hasGetOrSet = managerContent.includes('getOrSet');
  const hasClearByTag = managerContent.includes('clearByTag');
  const hasHitRate = managerContent.includes('hitRate');
  const hasHitsMisses = managerContent.includes('hits:') && managerContent.includes('misses:');
  
  if (hasGetOrSet && hasClearByTag && hasHitRate && hasHitsMisses) {
    console.log('✅ PASS: advanced-cache-manager has all required methods and properties');
  } else {
    console.log('❌ FAIL: advanced-cache-manager missing required features');
    console.log('   getOrSet:', hasGetOrSet);
    console.log('   clearByTag:', hasClearByTag);
    console.log('   hitRate:', hasHitRate);
    console.log('   hits/misses:', hasHitsMisses);
    allPassed = false;
  }
} catch (error) {
  console.log('❌ FAIL: Could not read advanced-cache-manager.ts');
  allPassed = false;
}

// Test 2: Check that optimized.ts imports from advanced-cache-manager
console.log('\nTest 2: Checking optimized.ts imports...');
try {
  const optimizedPath = path.join(__dirname, 'src/api/restaurant/optimized.ts');
  const optimizedContent = fs.readFileSync(optimizedPath, 'utf8');
  
  const correctImport = optimizedContent.includes("from '@/utils/advanced-cache-manager'");
  const wrongImport = optimizedContent.includes("from '@/utils/advanced-cache'");
  
  if (correctImport && !wrongImport) {
    console.log('✅ PASS: optimized.ts imports from advanced-cache-manager');
  } else {
    console.log('❌ FAIL: optimized.ts has incorrect import');
    console.log('   Correct import:', correctImport);
    console.log('   Wrong import:', wrongImport);
    allPassed = false;
  }
} catch (error) {
  console.log('❌ FAIL: Could not read optimized.ts');
  allPassed = false;
}

// Test 3: Check that production-monitoring has cleanup
console.log('\nTest 3: Checking production-monitoring cleanup...');
try {
  const monitoringPath = path.join(__dirname, 'src/utils/production-monitoring.ts');
  const monitoringContent = fs.readFileSync(monitoringPath, 'utf8');
  
  const hasDestroy = monitoringContent.includes('destroy()');
  const hasCleanup = monitoringContent.includes('clearInterval');
  const hasBeforeUnload = monitoringContent.includes('beforeunload');
  
  if (hasDestroy && hasCleanup && hasBeforeUnload) {
    console.log('✅ PASS: production-monitoring has proper cleanup');
  } else {
    console.log('❌ FAIL: production-monitoring missing cleanup features');
    console.log('   destroy:', hasDestroy);
    console.log('   clearInterval:', hasCleanup);
    console.log('   beforeunload:', hasBeforeUnload);
    allPassed = false;
  }
} catch (error) {
  console.log('❌ FAIL: Could not read production-monitoring.ts');
  allPassed = false;
}

// Test 4: Check that system-diagnostics has cleanup
console.log('\nTest 4: Checking system-diagnostics cleanup...');
try {
  const diagnosticsPath = path.join(__dirname, 'src/utils/system-diagnostics.ts');
  const diagnosticsContent = fs.readFileSync(diagnosticsPath, 'utf8');
  
  const hasStopMonitoring = diagnosticsContent.includes('stopMonitoring');
  const hasClearInterval = diagnosticsContent.includes('clearInterval');
  
  if (hasStopMonitoring && hasClearInterval) {
    console.log('✅ PASS: system-diagnostics has proper cleanup');
  } else {
    console.log('❌ FAIL: system-diagnostics missing cleanup features');
    console.log('   stopMonitoring:', hasStopMonitoring);
    console.log('   clearInterval:', hasClearInterval);
    allPassed = false;
  }
} catch (error) {
  console.log('❌ FAIL: Could not read system-diagnostics.ts');
  allPassed = false;
}

// Test 5: Check that system-health has cleanup
console.log('\nTest 5: Checking system-health cleanup...');
try {
  const healthPath = path.join(__dirname, 'src/utils/system-health.ts');
  const healthContent = fs.readFileSync(healthPath, 'utf8');
  
  const hasStopMonitoring = healthContent.includes('stopMonitoring');
  const hasClearInterval = healthContent.includes('clearInterval');
  
  if (hasStopMonitoring && hasClearInterval) {
    console.log('✅ PASS: system-health has proper cleanup');
  } else {
    console.log('❌ FAIL: system-health missing cleanup features');
    console.log('   stopMonitoring:', hasStopMonitoring);
    console.log('   clearInterval:', hasClearInterval);
    allPassed = false;
  }
} catch (error) {
  console.log('❌ FAIL: Could not read system-health.ts');
  allPassed = false;
}

// Test 6: Check that advanced-cache re-exports from manager
console.log('\nTest 6: Checking advanced-cache re-exports...');
try {
  const cachePath = path.join(__dirname, 'src/utils/advanced-cache.ts');
  const cacheContent = fs.readFileSync(cachePath, 'utf8');
  
  const reExports = cacheContent.includes("from './advanced-cache-manager'");
  const exportsRestaurantCache = cacheContent.includes('export {') && cacheContent.includes('restaurantCache');
  
  if (reExports && exportsRestaurantCache) {
    console.log('✅ PASS: advanced-cache re-exports from advanced-cache-manager');
  } else {
    console.log('❌ FAIL: advanced-cache missing re-exports');
    console.log('   re-exports:', reExports);
    console.log('   exports restaurantCache:', exportsRestaurantCache);
    allPassed = false;
  }
} catch (error) {
  console.log('❌ FAIL: Could not read advanced-cache.ts');
  allPassed = false;
}

// Test 7: Check that error handling is improved in cache manager
console.log('\nTest 7: Checking error handling in cache manager...');
try {
  const managerPath = path.join(__dirname, 'src/utils/advanced-cache-manager.ts');
  const managerContent = fs.readFileSync(managerPath, 'utf8');
  
  const hasErrorHandler = managerContent.includes('ErrorHandler.handle');
  const noEmptyCatch = !managerContent.includes('// Ignore storage errors');
  
  if (hasErrorHandler && noEmptyCatch) {
    console.log('✅ PASS: cache manager has proper error handling');
  } else {
    console.log('❌ FAIL: cache manager error handling needs improvement');
    console.log('   has ErrorHandler:', hasErrorHandler);
    console.log('   no empty catch:', noEmptyCatch);
    allPassed = false;
  }
} catch (error) {
  console.log('❌ FAIL: Could not read advanced-cache-manager.ts');
  allPassed = false;
}

// Summary
console.log('\n=== TEST SUMMARY ===');
if (allPassed) {
  console.log('✅ ALL TESTS PASSED! All systems fixes are in place.');
  process.exit(0);
} else {
  console.log('❌ SOME TESTS FAILED! Please review the failures above.');
  process.exit(1);
}
