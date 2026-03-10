

# Fix Booking and Restaurant Registration Errors

## Problem 1: `notifications_type_check` Constraint Violation

The database constraint currently allows only 12 types:
`reservation_confirmed`, `reservation_cancelled`, `table_ready`, `special_offer`, `review_response`, `new_booking`, `reservation_reminder`, `system_announcement`, `staff_assigned`, `schedule_update`, `shift_reminder`, `staff_invitation`

But the codebase also uses these types (which are **not** in the constraint):
- `booking_confirmation` (used in `src/api/types.ts` type definitions)
- Various types inserted via `notification-service.ts`

**Fix:** Run a migration to drop and recreate the constraint with a comprehensive list of all types used across the codebase. Add: `booking_confirmation`, `reminder`, `cancellation`, `waitlist_update`, `review_request`, `system_notification`, `system_alert`, `booking_cancellation`.

## Problem 2: Restaurant Registration Column Mismatch

In `src/components/restaurant-registration/RestaurantRegistrationForm.tsx` line 486, the insert uses `phone_number` but the `restaurants` table column is `phone`.

Also line 492: `subscription_plan: partnerInfo?.subscription_plans?.name` passes a **string** name to a **UUID** column. Should use the plan ID instead.

**Fix in RestaurantRegistrationForm.tsx:**
- Change `phone_number: primaryLoc.phone_number` → `phone: primaryLoc.phone_number`
- Change `subscription_plan: partnerInfo?.subscription_plans?.name || null` → `subscription_plan: partnerInfo?.subscription_plan_id || null`

## Problem 3: Partnership Registration Column Mismatch

In `src/pages/Partnership.tsx` line 120, the insert uses `business_phone: data.businessInfo.business_phone_number` but the `restaurant_partners` table column is `business_phone` — this one is actually correct. No change needed here.

---

## Implementation Summary

| File | Change |
|------|--------|
| **SQL Migration** | Update `notifications_type_check` constraint to include all notification types used in code |
| `src/components/restaurant-registration/RestaurantRegistrationForm.tsx` | Fix `phone_number` → `phone`, fix `subscription_plan` to use UUID |

