# Admin Testing Guide - Restaurant Registration & Subscriptions

This guide provides instructions for administrators to use the new Testing Panel to validate restaurant registration flows, subscription plan scenarios, and account activation workflows.

## Accessing the Testing Panel

1. Log in as a **System Administrator** or **Super Admin**.
2. Navigate to the **Admin Dashboard** (/admin).
3. Select **Testing Panel** from the sidebar menu.

## Available Testing Scenarios

### 1. Create a Test Partner
- **Purpose**: Quickly generate a test account with specific plan combinations.
- **Action**: Click the **"Create Test Partner"** button at the top of the panel.
- **Inputs**: Provide a Business Name, Email, and select a Subscription Plan.
- **Result**: A new partner record will be created instantly, allowing you to test their dashboard experience.

### 2. Simulate Subscription Payment
- **Purpose**: Test how the system handles a successful payment.
- **Action**: Click the **Credit Card icon** in the Actions column.
- **Result**: `subscription_status` set to `active`, end date extended by 30 days.

### 3. Simulate Payment Failure
- **Purpose**: Test how the system handles payment expiration/failure.
- **Action**: Click the **Credit Card icon with an X** (Simulate Failure).
- **Result**: `subscription_status` set to `expired`.

### 4. Simulate Trial Expiry
- **Purpose**: Test the transition from trial to paid status.
- **Action**: Click the **Clock icon** (Simulate Trial Expiry).
- **Result**: `trial_end_date` set to a past date, `subscription_status` set to `expired`.

### 5. Activate Account & Complete Onboarding
- **Purpose**: Test the full activation workflow.
- **Action**: Click the **Green Checkmark icon**.
- **Result**: `subscription_status` set to `active`, `onboarding_completed` set to `true`.

### 6. Delete Partner (Cleanup)
- **Purpose**: Clean up test data after testing.
- **Action**: Click the **Trash icon**.
- **Result**: The partner and their associated restaurant data will be permanently removed.

### 3. Modify Subscription Details (Manual Edit)
- **Purpose**: Test specific boundary conditions (e.g., expired trials, different plans).
- **Action**: Click the **Edit** button for a partner.
- **Options**:
  - **Subscription Plan**: Change the partner's assigned plan.
  - **Onboarding Status**: Manually toggle whether onboarding is finished.
  - **Subscription Status**: Set to `trial`, `active`, `expired`, or `cancelled`.
  - **Trial/Subscription End Dates**: Manually set dates to test expiration logic.

## Technical Changes Overview

### Database Schema Updates
- **Backward Compatibility**: The `restaurants` table now maps legacy fields to ensure old accounts continue to work:
  - `cuisine` -> `cuisine_type`, `cuisine_type_raw`
  - `capacity` -> `seating_capacity`
- **New Relationships**: Foreign keys have been validated between `restaurant_partners`, `restaurants`, and `subscription_plans`.

### UI/UX Improvements
- **Partner Registration**: The country field is now enabled by default to "United States" but can be modified for international partners.
- **Error Handling**: Form submissions now provide specific error messages from Supabase instead of generic "Registration failed" messages.
- **Dashboard Linking**: The "Create Restaurant" button on the owner dashboard now correctly links to the registration flow.

## Running Automated Tests

To run the newly added tests for the registration flow and testing panel:

```bash
npm test src/components/partnership/PartnerRegistrationForm.test.tsx
npm test src/components/restaurant-registration/RestaurantRegistrationForm.test.tsx
npm test src/components/admin/TestingPanel.test.tsx
```

These tests cover:
- Multi-step form validation and navigation (Partner & Restaurant forms).
- Successful registration submission with mocked Supabase client.
- Admin panel data fetching, simulation actions, and test partner creation.
- Rollback logic during failed registration processes.
