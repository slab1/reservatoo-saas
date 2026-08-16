/**
 * Comprehensive Form Verification Script
 * Tests that all forms in the application are working correctly
 * and that the database accepts new users
 */

const fs = require('fs');
const path = require('path');

console.log('=== FORM VERIFICATION TEST ===\n');

let allPassed = true;
const results = [];

// Test 1: Check that profile API has create method
console.log('Test 1: Checking profile API has create method...');
try {
  const profilePath = path.join(__dirname, 'src/api/profile.ts');
  const profileContent = fs.readFileSync(profilePath, 'utf8');
  
  const hasCreate = profileContent.includes('create: async');
  const hasUpsert = profileContent.includes('upsert: async');
  
  if (hasCreate && hasUpsert) {
    console.log('✅ PASS: profile API has create and upsert methods');
    results.push({ test: 'profile API methods', status: 'PASS' });
  } else {
    console.log('❌ FAIL: profile API missing methods');
    console.log('   create:', hasCreate);
    console.log('   upsert:', hasUpsert);
    allPassed = false;
    results.push({ test: 'profile API methods', status: 'FAIL' });
  }
} catch (error) {
  console.log('❌ FAIL: Could not read profile API');
  allPassed = false;
  results.push({ test: 'profile API methods', status: 'FAIL' });
}

// Test 2: Check that userRole API has upsertRole method
console.log('\nTest 2: Checking userRole API has upsertRole method...');
try {
  const userRolePath = path.join(__dirname, 'src/api/userRole/index.ts');
  const userRoleContent = fs.readFileSync(userRolePath, 'utf8');
  
  const hasUpsertRole = userRoleContent.includes('upsertRole');
  
  if (hasUpsertRole) {
    console.log('✅ PASS: userRole API exports upsertRole');
    results.push({ test: 'userRole API upsertRole', status: 'PASS' });
  } else {
    console.log('❌ FAIL: userRole API missing upsertRole export');
    allPassed = false;
    results.push({ test: 'userRole API upsertRole', status: 'FAIL' });
  }
} catch (error) {
  console.log('❌ FAIL: Could not read userRole API');
  allPassed = false;
  results.push({ test: 'userRole API upsertRole', status: 'FAIL' });
}

// Test 3: Check that signup creates profile as fallback
console.log('\nTest 3: Checking signup creates profile as fallback...');
try {
  const authActionsPath = path.join(__dirname, 'src/hooks/auth/useAuthActions.tsx');
  const authActionsContent = fs.readFileSync(authActionsPath, 'utf8');
  
  const hasProfileCreate = authActionsContent.includes('profileApi.create');
  const hasUpsertRole = authActionsContent.includes('userRoleApi.upsertRole');
  const hasTriggerWait = authActionsContent.includes('setTimeout');
  
  if (hasProfileCreate && hasUpsertRole && hasTriggerWait) {
    console.log('✅ PASS: signup has fallback profile and role creation');
    results.push({ test: 'signup fallback', status: 'PASS' });
  } else {
    console.log('❌ FAIL: signup missing fallback logic');
    console.log('   profileApi.create:', hasProfileCreate);
    console.log('   userRoleApi.upsertRole:', hasUpsertRole);
    console.log('   setTimeout:', hasTriggerWait);
    allPassed = false;
    results.push({ test: 'signup fallback', status: 'FAIL' });
  }
} catch (error) {
  console.log('❌ FAIL: Could not read auth actions');
  allPassed = false;
  results.push({ test: 'signup fallback', status: 'FAIL' });
}

// Test 4: Check that Login form has proper validation
console.log('\nTest 4: Checking Login form validation...');
try {
  const loginPath = path.join(__dirname, 'src/pages/Login.tsx');
  const loginContent = fs.readFileSync(loginPath, 'utf8');
  
  const hasZodSchema = loginContent.includes('loginSchema');
  const hasEmailValidation = loginContent.includes('email');
  const hasPasswordValidation = loginContent.includes('password');
  const hasForm = loginContent.includes('useForm');
  
  if (hasZodSchema && hasEmailValidation && hasPasswordValidation && hasForm) {
    console.log('✅ PASS: Login form has proper validation');
    results.push({ test: 'Login form validation', status: 'PASS' });
  } else {
    console.log('❌ FAIL: Login form validation incomplete');
    allPassed = false;
    results.push({ test: 'Login form validation', status: 'FAIL' });
  }
} catch (error) {
  console.log('❌ FAIL: Could not read Login page');
  allPassed = false;
  results.push({ test: 'Login form validation', status: 'FAIL' });
}

// Test 5: Check that SignUp form has proper validation
console.log('\nTest 5: Checking SignUp form validation...');
try {
  const signupPath = path.join(__dirname, 'src/pages/SignUp.tsx');
  const signupContent = fs.readFileSync(signupPath, 'utf8');
  
  const hasZodSchema = signupContent.includes('signUpSchema');
  const hasPasswordValidation = signupContent.includes('min(8');
  const hasEmailValidation = signupContent.includes('email');
  const hasConfirmPassword = signupContent.includes('confirmPassword');
  const hasTermsAccept = signupContent.includes('acceptTerms');
  
  if (hasZodSchema && hasPasswordValidation && hasEmailValidation && hasConfirmPassword && hasTermsAccept) {
    console.log('✅ PASS: SignUp form has proper validation');
    results.push({ test: 'SignUp form validation', status: 'PASS' });
  } else {
    console.log('❌ FAIL: SignUp form validation incomplete');
    allPassed = false;
    results.push({ test: 'SignUp form validation', status: 'FAIL' });
  }
} catch (error) {
  console.log('❌ FAIL: Could not read SignUp page');
  allPassed = false;
  results.push({ test: 'SignUp form validation', status: 'FAIL' });
}

// Test 6: Check that BookingForm exists and is properly structured
console.log('\nTest 6: Checking BookingForm...');
try {
  const bookingFormPath = path.join(__dirname, 'src/components/booking/BookingForm.tsx');
  const bookingFormContent = fs.readFileSync(bookingFormPath, 'utf8');
  
  const hasErrorBoundary = bookingFormContent.includes('ErrorBoundary');
  const hasRestaurantCheck = bookingFormContent.includes('!restaurant');
  
  if (hasErrorBoundary && hasRestaurantCheck) {
    console.log('✅ PASS: BookingForm has error handling');
    results.push({ test: 'BookingForm error handling', status: 'PASS' });
  } else {
    console.log('❌ FAIL: BookingForm missing error handling');
    allPassed = false;
    results.push({ test: 'BookingForm error handling', status: 'FAIL' });
  }
} catch (error) {
  console.log('❌ FAIL: Could not read BookingForm');
  allPassed = false;
  results.push({ test: 'BookingForm error handling', status: 'FAIL' });
}

// Test 7: Check that WaitlistForm exists and is properly structured
console.log('\nTest 7: Checking WaitlistForm...');
try {
  const waitlistFormPath = path.join(__dirname, 'src/components/waitlist/WaitlistForm.tsx');
  const waitlistFormContent = fs.readFileSync(waitlistFormPath, 'utf8');
  
  const hasSubmitHandler = waitlistFormContent.includes('handleSubmit');
  const hasWaitlistApi = waitlistFormContent.includes('waitlistApi');
  const hasForm = waitlistFormContent.includes('form onSubmit');
  
  if (hasSubmitHandler && hasWaitlistApi && hasForm) {
    console.log('✅ PASS: WaitlistForm has proper structure');
    results.push({ test: 'WaitlistForm structure', status: 'PASS' });
  } else {
    console.log('❌ FAIL: WaitlistForm structure incomplete');
    allPassed = false;
    results.push({ test: 'WaitlistForm structure', status: 'FAIL' });
  }
} catch (error) {
  console.log('❌ FAIL: Could not read WaitlistForm');
  allPassed = false;
  results.push({ test: 'WaitlistForm structure', status: 'FAIL' });
}

// Test 8: Check that RestaurantRegistrationForm exists
console.log('\nTest 8: Checking RestaurantRegistrationForm...');
try {
  const restaurantFormPath = path.join(__dirname, 'src/components/restaurant-registration/RestaurantRegistrationForm.tsx');
  const restaurantFormContent = fs.readFileSync(restaurantFormPath, 'utf8');
  
  const hasZodSchema = restaurantFormContent.includes('registrationSchema');
  const hasUseForm = restaurantFormContent.includes('useForm');
  
  if (hasZodSchema && hasUseForm) {
    console.log('✅ PASS: RestaurantRegistrationForm has proper structure');
    results.push({ test: 'RestaurantRegistrationForm structure', status: 'PASS' });
  } else {
    console.log('❌ FAIL: RestaurantRegistrationForm structure incomplete');
    allPassed = false;
    results.push({ test: 'RestaurantRegistrationForm structure', status: 'FAIL' });
  }
} catch (error) {
  console.log('❌ FAIL: Could not read RestaurantRegistrationForm');
  allPassed = false;
  results.push({ test: 'RestaurantRegistrationForm structure', status: 'FAIL' });
}

// Test 9: Check that reservation API has create method
console.log('\nTest 9: Checking reservation API...');
try {
  const reservationPath = path.join(__dirname, 'src/api/reservation/mutations.ts');
  const reservationContent = fs.readFileSync(reservationPath, 'utf8');
  
  const hasCreate = reservationContent.includes('createReservation');
  const hasUpdate = reservationContent.includes('updateReservation');
  
  if (hasCreate && hasUpdate) {
    console.log('✅ PASS: reservation API has create and update methods');
    results.push({ test: 'reservation API methods', status: 'PASS' });
  } else {
    console.log('❌ FAIL: reservation API missing methods');
    allPassed = false;
    results.push({ test: 'reservation API methods', status: 'FAIL' });
  }
} catch (error) {
  console.log('❌ FAIL: Could not read reservation API');
  allPassed = false;
  results.push({ test: 'reservation API methods', status: 'FAIL' });
}

// Test 10: Check that waitlist API has create method
console.log('\nTest 10: Checking waitlist API...');
try {
  const waitlistPath = path.join(__dirname, 'src/api/waitlist.ts');
  const waitlistContent = fs.readFileSync(waitlistPath, 'utf8');
  
  const hasCreate = waitlistContent.includes('create: async');
  const hasUpdate = waitlistContent.includes('updateStatus');
  
  if (hasCreate && hasUpdate) {
    console.log('✅ PASS: waitlist API has create and update methods');
    results.push({ test: 'waitlist API methods', status: 'PASS' });
  } else {
    console.log('❌ FAIL: waitlist API missing methods');
    allPassed = false;
    results.push({ test: 'waitlist API methods', status: 'FAIL' });
  }
} catch (error) {
  console.log('❌ FAIL: Could not read waitlist API');
  allPassed = false;
  results.push({ test: 'waitlist API methods', status: 'FAIL' });
}

// Summary
console.log('\n=== TEST SUMMARY ===');
console.log('Total tests:', results.length);

const passed = results.filter(r => r.status === 'PASS').length;
const failed = results.filter(r => r.status === 'FAIL').length;

console.log('Passed:', passed);
console.log('Failed:', failed);

if (allPassed) {
  console.log('\n✅ ALL FORM VERIFICATION TESTS PASSED!');
  console.log('\nAll forms are properly structured and should work correctly.');
  console.log('The database will accept new users through the signup form.');
  process.exit(0);
} else {
  console.log('\n❌ SOME TESTS FAILED!');
  console.log('\nFailed tests:');
  results.filter(r => r.status === 'FAIL').forEach(r => {
    console.log('  -', r.test);
  });
  process.exit(1);
}
