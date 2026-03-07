

# Suggestions for Reservatoo

Based on exploring the codebase and running a security scan, here are the most impactful next steps:

## Critical: Security Vulnerabilities (5 errors found)

The security scan revealed serious issues that should be addressed before any production deployment:

1. **Profiles table exposes emails, phone numbers, and addresses publicly** -- The "Public profiles are viewable by everyone" RLS policy lets unauthenticated users read all customer PII. Fix: restrict SELECT to authenticated users only, or create a public view that excludes sensitive columns.

2. **SECURITY DEFINER functions lack auth validation** -- `is_owner`, `is_admin`, `is_restaurant_owner`, and `get_user_role` accept external `user_id` parameters without validating against `auth.uid()`. This enables privilege escalation. Fix: hardcode `auth.uid()` inside each function instead of accepting parameters.

3. **Leaked password protection disabled** -- Enable this in Supabase Auth settings.

4. **17 functions missing `search_path`** -- All database functions should set `search_path = public` to prevent search path injection.

## High-Impact Feature Suggestions

1. **Dark mode toggle** -- The app uses Tailwind's theme system and `next-themes` is installed but there's no visible toggle. Adding one to the header would be a quick win.

2. **Real-time reservation updates** -- Use Supabase Realtime to push reservation status changes to users instead of requiring page refresh.

3. **Email notifications** -- Send confirmation emails when bookings are created/modified using a Supabase Edge Function + an email provider.

4. **Restaurant reviews and ratings** -- Allow users to leave reviews after their reservation, with star ratings and text feedback displayed on restaurant detail pages.

5. **Analytics dashboard for restaurant owners** -- Show booking trends, peak hours, popular time slots, and revenue estimates on the RestaurantOwner page.

