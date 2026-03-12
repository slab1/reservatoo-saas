

# Standardize All Table Relationships to `user_id`

## Problem

Four tables still use `customer_id` instead of `user_id`, breaking the project's naming convention:

| Table | Current | Has FK? | Code uses it? |
|-------|---------|---------|---------------|
| `payments` | `customer_id` (NOT NULL) | No FK | Yes (StripePaymentForm, stripe-webhook) |
| `orders` | `customer_id` | FK → auth.users | No code references |
| `notifications` | Both `customer_id` AND `user_id` | FK only on `user_id` | Code uses `user_id` only |
| `security_events` | `customer_id` | No FK | No code references |

Additionally, two FK constraint names are misleading (reference `user_id` but named `*_customer_id_fkey`):
- `email_notifications_customer_id_fkey`
- `sms_notifications_customer_id_fkey`

## Plan

### 1. SQL Migration — Rename columns and fix FKs

- **`payments`**: Rename `customer_id` → `user_id`, add FK to `auth.users(id)`
- **`orders`**: Rename `customer_id` → `user_id`, rename FK constraint accordingly
- **`notifications`**: Drop the unused `customer_id` column
- **`security_events`**: Rename `customer_id` → `user_id`
- Rename misleading FK constraints on `email_notifications` and `sms_notifications`
- Recreate any views (`v_restaurants`, `v_restaurants_with_location`, `user_roles_with_customer`, `capacity_status_view`) that reference the old column names

### 2. Code Fixes

| File | Change |
|------|--------|
| `src/components/payment/StripePaymentForm.tsx` | `customer_id: user.id` → `user_id: user.id` |
| `supabase/functions/stripe-webhook/index.ts` | `customer_id: metadata.customer_id` → `user_id: metadata.customer_id` (2 places) |
| `src/integrations/supabase/custom-types.ts` | Update `WaitlistRow`/`WaitlistInsert`/`WaitlistUpdate` if they still reference `customer_id` |

No changes needed for `orders` or `security_events` (no code references them).

### 3. Summary

This migration completes the `user_id` standardization across **all** remaining tables, eliminating the last `customer_id` references in the database schema.

