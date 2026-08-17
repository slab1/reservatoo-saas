# Admin Workflow Documentation

This document describes the procedures for accessing and using the Reservatoo Admin Interface.

## 1. Accessing the Admin Interface

### Prerequisites
- You must have an account with one of the following roles: `superadmin`, `system_admin`, or `admin`.
- Your role must be assigned in the `user_roles` table in Supabase.

### Steps
1. Log in to the application using your admin credentials.
2. Navigate to `/admin` in your browser.
3. You will be greeted by the Admin Dashboard. If you see "Access Denied", your account does not have sufficient permissions.

## 2. Data Input Procedures

The Admin Interface allows you to manage core platform data through structured forms.

### Managing Restaurants
1. Go to the **Restaurants** tab in the sidebar.
2. Click **Add Restaurant** to create a new entry.
3. Fill in the required fields (Name, Description, etc.).
4. Click **Save**.
5. To edit, click the **Edit** icon on any restaurant row.
6. To delete, click the **Trash** icon. **Note**: Deleting a restaurant is a critical operation and requires confirmation.

### Managing Locations
1. Go to the **Locations** tab.
2. Locations are tied to restaurants. You can add a new location for an existing restaurant.
3. Fill in the address, contact info, and operating hours.
4. Validation is enforced on all fields.
5. **Map Integration**: The system uses a free map (OpenStreetMap) to display restaurant locations. Addresses are automatically geocoded when the map is loaded. Ensure addresses are accurate for the best mapping results.

### Managing Users & Roles
1. Go to the **Users** tab.
2. You can search for users by name or email.
3. Use the **Role Selector** to change a user's permissions.
4. Changes are applied immediately after confirmation.

### Managing Subscriptions & Feature Overrides (superadmin / system_admin only)
The **Subscriptions** tab controls plan availability and per-restaurant feature
overrides. It is only visible to `superadmin` and `system_admin`.

1. Go to the **Subscriptions** tab in the sidebar.
2. The **Subscription Plans** table lists the active plans (Free / Basic /
   Starter / Professional / Enterprise) with their seeded feature sets
   (Free 5 → Enterprise 25).
3. Below it, **Feature Overrides** lets you force any of the 25 catalog
   features **on or off for a single restaurant, regardless of its plan**:
   - Pick a restaurant from the dropdown (defaults to the first).
   - Each feature row shows its **effective** state — `On` / `Off`, plus a
     `forced` badge when an override is active — and an override selector:
     - **Plan default** — feature follows the restaurant's plan (clears any override).
     - **Force on** / **Force off** — override the plan for this restaurant.
4. Overrides apply immediately. Writes are restricted by RLS to platform
   admins, so restaurant owners cannot self-gate.
5. Effect on the owner dashboard: gated tabs (Waitlist, Staff, Inventory,
   Payments, Special Events, Inbox, Reviews, Analytics) are hidden when their
   feature is disabled; an open gated tab redirects to Overview. No data is
   deleted — the feature is simply hidden until re-enabled or upgraded.

## 3. Security and Auditing

### Row Level Security (RLS)
The database enforces strict RLS policies:
- **Regular Users**: Can only read public data (restaurants, locations) and their own private data (reservations, profile). They cannot modify any administrative data.
- **Admins**: Have full write access to core tables.

### Audit Trails
All administrative actions (Insert, Update, Delete) are automatically logged in the **Audit Logs**.
1. Navigate to the **Audit Logs** tab.
2. You can see the timestamp, action taken, the table affected, and the user who performed the action.
3. Click the **View** icon to see the exact data changes (Old vs. New).

## 4. Troubleshooting

### Access Denied
- **Issue**: You see an "Access Denied" message on a tab.
- **Solution**: Check your role in the `user_roles` table. Only `superadmin` and `system_admin` can access certain sensitive tabs like Audit Logs, System Config, and Subscriptions (incl. Feature Overrides).

### Failed to Save Data
- **Issue**: Error toast appears when saving a form.
- **Solution**: 
    1. Check for validation errors in the form fields.
    2. Ensure you have a stable internet connection to Supabase.
    3. Check the **Audit Logs** (if you have access) to see if there's a database-level error recorded.

### Random ID Generation
- **Note**: You do not need to provide IDs for new records. The system automatically generates a unique random UUID for every new entry at the database level.
