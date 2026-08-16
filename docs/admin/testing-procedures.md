
# Admin Testing Procedures & Registration Flow Documentation

This document outlines the changes made to the restaurant registration system and provides instructions for administrators to test various subscription and registration scenarios.

## Summary of Changes

### 1. Registration Flow Fixes
- **Validation & UI/UX**:
  - Improved phone number validation with international regex support.
  - Added capacity limits (max 1000) and improved error handling for large inputs.
  - Implemented a **rollback mechanism**: if location insertion fails during registration, the newly created restaurant record is automatically deleted to maintain database consistency.
  - Fixed a disabled "Country" field in the Partner Registration form.
- **Database Consistency**:
  - Created a **schema repair migration** (`20260117000000_fix_restaurant_registration_schema.sql`) to ensure all required columns (`seating_capacity`, `cuisine_type`, etc.) exist.
  - Added missing fields to the restaurant creation process for full backward compatibility.
  - Improved data mapping between tables.

### 2. Admin Testing Panel
The **Testing Panel** has been significantly enhanced with new capabilities.

#### New Features:
- **Create Test Partner**: Instantly create a dummy partner account with any subscription plan for testing without going through the full registration flow.
- **Simulate Failed Payment**: Set a partner's status to 'Expired' to test how the system handles payment failures.
- **Simulate Trial Expiry**: Quickly set a partner's trial to expired to test the transition to paid plans.
- **Delete Partner**: Easily clean up test data by deleting partners and their associated restaurant data.
- **Subscription Simulation**:
  - **Simulate Payment**: Quickly set a partner's subscription to 'Active' and extend their end date by 1 month.
  - **Activate Account**: Set a partner to 'Active' and mark their onboarding as 'Completed' in one click.

### 3. Automated Testing
- Added unit tests for the `TestingPanel` component to verify data fetching and simulation actions.
- Added unit tests for the `PartnerRegistrationForm` to verify multi-step validation and submission logic.
- Ensured all tests pass and are correctly typed.

## Admin Testing Procedures

### Testing Subscription Scenarios
1.  Navigate to the **Admin** dashboard.
2.  Select **Testing Panel** from the sidebar.
3.  Identify a partner in the list.
4.  **To test active subscription**: Click the **Credit Card** icon to simulate a successful payment. Verify the status changes to "Active" and the end date is extended.
5.  **To test account activation**: Click the **Green Checkmark** icon to activate the account and complete onboarding.
6.  **To test edge cases (e.g., Expired status)**: 
    - Click **Edit** on a partner.
    - Change the status to "Expired".
    - Set the "Subscription End" date to a past date.
    - Save and verify the UI reflects the expired state.

### Testing Registration Flow
1.  Log in as a new user.
2.  Navigate to the `/partnership` page.
3.  Select a subscription plan and complete the registration form.
4.  After submission, verify you are redirected to the restaurant owner dashboard.
5.  Go to the Admin Testing Panel to verify the new partner record was created with the correct plan and trial status.
