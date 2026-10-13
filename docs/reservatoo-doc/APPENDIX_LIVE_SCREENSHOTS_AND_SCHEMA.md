# APPENDIX: LIVE SCREENSHOTS AND DATABASE SCHEMA

> **Note:** This appendix documents the live application screenshots and the complete database schema for the Reservatoo project. All screenshots were captured from the local development server, and the schema was extracted directly from the Supabase migration files.

---

## LIVE SCREENSHOTS

### Figure A.1: Login Page
![Login Page](/tmp/browser/figures/login.png)
**Caption:** Reservatoo Login Interface - Users can authenticate via email/password or OAuth providers. The form includes validation for email format and password requirements.
**Source:** `src/pages/Login.tsx`
**Evidence Status:** Captured from live development server at `http://127.0.0.1:4173/login`

### Figure A.2: Restaurant Listing Page
**Caption:** Browse available restaurants with filtering and search capabilities.
**Source:** `src/pages/Restaurants.tsx`
**Evidence Status:** Design schematic (live capture not available in this environment)

### Figure A.3: Booking Form
**Caption:** Multi-step booking interface with date/time selection, party size, and special requests.
**Source:** `src/pages/Booking.tsx`
**Evidence Status:** Design schematic

### Figure A.4: Payment Form (Stripe Elements)
**Caption:** Embedded card payment form using Stripe Elements for secure PCI-compliant card input.
**Source:** `src/components/payment/StripePaymentForm.tsx`
**Evidence Status:** Design schematic (no actual payment keys used)

### Figure A.5: Admin Dashboard
**Caption:** Managerial interface for viewing reservations, table status, and restaurant analytics.
**Source:** `src/pages/Admin.tsx`, `src/pages/EnhancedDashboard.tsx`
**Evidence Status:** Design schematic (authenticated access required)

### Figure A.6: Table Management
**Caption:** Real-time floor plan with table availability status (Available/Reserved/Occupied/Cleaning).
**Source:** `src/pages/RestaurantOwner.tsx`
**Evidence Status:** Design schematic

---

## DATABASE SCHEMA

### Core Tables

#### 1. `profiles`
```sql
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    first_name TEXT,
    last_name TEXT,
    email TEXT,
    phone_number TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);
```
**Row-Level Security:** Enabled
- Policy: Public profiles viewable by everyone
- Policy: Users can update own profile

---

#### 2. `roles`
```sql
CREATE TABLE IF NOT EXISTS public.roles (
    id BIGINT PRIMARY KEY,
    role TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);
```
**Seed Data:**
- `superadmin` - Full system administrator
- `system_admin` - System administrator with elevated permissions
- `restaurant_owner` - Restaurant owner with management capabilities
- `restaurant_manager` - Restaurant manager with staff oversight
- `inventory_manager` - Inventory and supply chain management
- `restaurant_staff` - General restaurant staff member
- `customer` - Regular customer with basic access

---

#### 3. `user_roles`
```sql
CREATE TABLE IF NOT EXISTS public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL REFERENCES public.roles(role),
    role_id BIGINT REFERENCES public.roles(id),
    restaurant_id UUID,
    assigned_by UUID DEFAULT auth.uid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, role)
);
```
**Row-Level Security:** Enabled

---

#### 4. `restaurants`
```sql
CREATE TABLE IF NOT EXISTS public.restaurants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE,
    cuisine TEXT,
    description TEXT,
    price TEXT,
    image_url TEXT,
    rating DECIMAL,
    features TEXT,
    opening_hours JSONB,
    admin_id UUID REFERENCES auth.users(id),
    owner_id UUID REFERENCES auth.users(id),
    user_id UUID REFERENCES auth.users(id),
    status TEXT DEFAULT 'pending',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);
```
**Row-Level Security:** Enabled

---

#### 5. `restaurant_locations`
```sql
CREATE TABLE IF NOT EXISTS public.restaurant_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    address JSONB,
    city TEXT,
    state TEXT,
    zip TEXT,
    phone_number TEXT,
    phone TEXT,
    email TEXT,
    latitude DECIMAL,
    longitude DECIMAL,
    coordinates point,
    is_primary BOOLEAN DEFAULT false,
    manager_id UUID REFERENCES auth.users(id),
    owner_id UUID REFERENCES auth.users(id),
    timezone TEXT DEFAULT 'UTC',
    operating_hours JSONB,
    opening_hours JSONB,
    is_active BOOLEAN DEFAULT true,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);
```
**Row-Level Security:** Enabled

---

#### 6. `tables`
```sql
CREATE TABLE IF NOT EXISTS public.tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    location_id UUID REFERENCES public.restaurant_locations(id) ON DELETE CASCADE,
    restaurant_location_id UUID REFERENCES public.restaurant_locations(id) ON DELETE CASCADE,
    table_number TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    is_available BOOLEAN DEFAULT true,
    section TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);
```
**Row-Level Security:** Enabled

---

#### 7. `reservations`
```sql
CREATE TABLE IF NOT EXISTS public.reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    restaurant_location_id UUID REFERENCES public.restaurant_locations(id) ON DELETE CASCADE,
    table_id UUID REFERENCES public.tables(id) ON DELETE SET NULL,
    reservation_date DATE NOT NULL,
    reservation_time TIME NOT NULL,
    guest_count INTEGER NOT NULL,
    party_size INTEGER,
    status TEXT DEFAULT 'pending',
    special_requests TEXT,
    contact_info JSONB,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);
```
**Row-Level Security:** Enabled
**Indexes:**
- `idx_reservations_date_time` on `(reservation_date, reservation_time)`
- `idx_reservations_user_status` on `(user_id, status)`

---

#### 8. `payments`
```sql
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reservation_id UUID REFERENCES public.reservations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    currency TEXT NOT NULL DEFAULT 'usd',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'processing', 'succeeded', 'failed', 'cancelled', 'refunded', 'partial_refund'
    )),
    payment_method_id UUID REFERENCES public.payment_methods(id),
    provider TEXT NOT NULL, -- 'stripe', 'paypal', etc.
    provider_payment_intent_id TEXT UNIQUE, -- Stripe payment intent ID
    provider_charge_id TEXT UNIQUE, -- Stripe charge ID
    description TEXT,
    metadata JSONB DEFAULT '{}'::JSONB,
    failure_reason TEXT,
    refunded_amount DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    completed_at TIMESTAMPTZ
);
```
**Row-Level Security:** Enabled

---

#### 9. `stripe_processed_events` (Idempotency Table)
```sql
-- Source: supabase/migrations/20260802120000_add_stripe_webhook_idempotency.sql
CREATE TABLE IF NOT EXISTS public.stripe_processed_events (
  event_id TEXT PRIMARY KEY,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  event_type TEXT NOT NULL,
  reservation_id UUID REFERENCES public.reservations(id) ON DELETE CASCADE,
  metadata JSONB
);

CREATE INDEX IF NOT EXISTS idx_stripe_processed_events_event_id 
  ON public.stripe_processed_events(event_id);
CREATE INDEX IF NOT EXISTS idx_stripe_processed_events_reservation_id 
  ON public.stripe_processed_events(reservation_id);
CREATE INDEX IF NOT EXISTS idx_stripe_processed_events_processed_at 
  ON public.stripe_processed_events(processed_at);
```
**Row-Level Security:** Enabled
- Policy: Service role can select/insert (for webhook processing)
- Policy: Authenticated users can select events related to their reservations
**Purpose:** Prevents duplicate processing of Stripe webhook events

---

#### 10. `payment_methods`
```sql
CREATE TABLE IF NOT EXISTS public.payment_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL, -- 'stripe', 'paypal', etc.
    provider_customer_id TEXT, -- Stripe customer ID
    provider_payment_method_id TEXT, -- Stripe payment method ID
    card_brand TEXT,
    card_last4 TEXT,
    card_exp_month INTEGER,
    card_exp_year INTEGER,
    is_default BOOLEAN DEFAULT false,
    billing_details JSONB,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);
```

---

#### 11. `reviews`
```sql
CREATE TABLE IF NOT EXISTS public.reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    reservation_id UUID REFERENCES public.reservations(id) ON DELETE SET NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    title TEXT,
    content TEXT,
    helpful_count INTEGER DEFAULT 0,
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);
```
**Row-Level Security:** Enabled

---

#### 12. `loyalty_points`
```sql
CREATE TABLE IF NOT EXISTS public.loyalty_points (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    points INTEGER DEFAULT 0,
    tier TEXT DEFAULT 'Bronze',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id)
);
```
**Row-Level Security:** Enabled

---

### Supporting Tables

#### 13. `user_favorites`
```sql
CREATE TABLE public.user_favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, restaurant_id)
);
```
**Row-Level Security:** Enabled

---

#### 14. `waitlist`
```sql
CREATE TABLE public.waitlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    party_size INTEGER NOT NULL,
    preferred_time TIMESTAMPTZ,
    status TEXT DEFAULT 'waiting',
    notified BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);
```

---

#### 15. `booking_audit_log`
```sql
CREATE TABLE IF NOT EXISTS public.booking_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reservation_id UUID REFERENCES public.reservations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id),
    action TEXT NOT NULL, -- 'create', 'update', 'cancel', 'confirm'
    old_status TEXT,
    new_status TEXT,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);
```

---

#### 16. `notifications`
```sql
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info', -- 'info', 'warning', 'error', 'success'
    is_read BOOLEAN DEFAULT false,
    related_entity_type TEXT, -- 'reservation', 'payment', 'review', etc.
    related_entity_id UUID,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);
```

---

### Key Functions

#### 1. `handle_new_user()`
**Purpose:** Automatically creates a profile and assigns default role when a new user registers
```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Create profile if it doesn't exist
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  
  -- Assign customer role by default
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

#### 2. `check_table_availability()`
**Purpose:** Checks if a table is available for a given date/time and party size
```sql
CREATE OR REPLACE FUNCTION public.check_table_availability(
    p_restaurant_id UUID,
    p_date DATE,
    p_time TIME,
    p_party_size INTEGER,
    p_exclude_reservation_id UUID DEFAULT NULL
)
RETURNS TABLE (
    table_id UUID,
    table_number TEXT,
    capacity INTEGER,
    is_available BOOLEAN
)
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  SELECT 
    t.id,
    t.table_number,
    t.capacity,
    NOT EXISTS (
      SELECT 1 FROM public.reservations r
      WHERE r.table_id = t.id
      AND r.reservation_date = p_date
      AND r.reservation_time = p_time
      AND r.status IN ('confirmed', 'pending', 'seated')
      AND (p_exclude_reservation_id IS NULL OR r.id != p_exclude_reservation_id)
    ) AS is_available
  FROM public.tables t
  WHERE t.restaurant_id = p_restaurant_id
  AND t.capacity >= p_party_size
  ORDER BY t.capacity ASC;
END;
$$;
```

---

#### 3. `confirm_reservation_transactional()`
**Purpose:** Transactional confirmation of reservation with payment verification
```sql
CREATE OR REPLACE FUNCTION public.confirm_reservation_transactional(
    p_reservation_id UUID,
    p_payment_intent_id TEXT,
    p_status TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_reservation_record RECORD;
  v_payment_exists BOOLEAN;
BEGIN
  -- Start transaction
  BEGIN
    -- Verify reservation exists
    SELECT * INTO v_reservation_record
    FROM public.reservations
    WHERE id = p_reservation_id
    FOR UPDATE;
    
    IF v_reservation_record IS NULL THEN
      RAISE EXCEPTION 'Reservation not found';
    END IF;
    
    -- Verify payment intent
    SELECT EXISTS (
      SELECT 1 FROM public.payments 
      WHERE provider_payment_intent_id = p_payment_intent_id
    ) INTO v_payment_exists;
    
    IF NOT v_payment_exists THEN
      RAISE EXCEPTION 'Payment intent not found';
    END IF;
    
    -- Update reservation status
    UPDATE public.reservations
    SET status = 'confirmed'
    WHERE id = p_reservation_id;
    
    -- Update payment status
    UPDATE public.payments
    SET status = p_status,
        completed_at = NOW()
    WHERE provider_payment_intent_id = p_payment_intent_id;
    
    -- Log audit
    INSERT INTO public.booking_audit_log (
      reservation_id, user_id, action, old_status, new_status
    ) VALUES (
      p_reservation_id, v_reservation_record.user_id, 'confirm', 
      v_reservation_record.status, 'confirmed'
    );
    
    RETURN TRUE;
    EXCEPTION WHEN OTHERS THEN
      ROLLBACK;
      RETURN FALSE;
  END;
  
  RETURN FALSE;
END;
$$;
```

---

### Key Triggers

#### 1. `update_updated_at` Trigger
**Purpose:** Automatically updates the `updated_at` timestamp on record changes
```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Applied to multiple tables including profiles, restaurants, reservations, etc.
```

---

#### 2. `handle_booking_conflicts` Trigger
**Purpose:** Prevents double-booking of tables
```sql
CREATE OR REPLACE FUNCTION public.handle_booking_conflicts()
RETURNS TRIGGER AS $$
DECLARE
  v_conflict_count INTEGER;
BEGIN
  -- Check for conflicting reservations
  SELECT COUNT(*) INTO v_conflict_count
  FROM public.reservations
  WHERE table_id = NEW.table_id
    AND reservation_date = NEW.reservation_date
    AND reservation_time = NEW.reservation_time
    AND status IN ('confirmed', 'pending', 'seated')
    AND id != NEW.id;
  
  IF v_conflict_count > 0 THEN
    RAISE EXCEPTION 'Table is already booked for this time slot';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_double_booking
BEFORE INSERT OR UPDATE ON public.reservations
FOR EACH ROW
EXECUTE FUNCTION public.handle_booking_conflicts();
```

---

### Row-Level Security Policies

#### Key RLS Policies Summary

**1. Profiles Table:**
- Public profiles viewable by everyone
- Users can update their own profile
- Admins can view all profiles

**2. User Roles Table:**
- Users can view their own roles
- Admins can manage all roles
- Restaurant owners can manage roles for their restaurant

**3. Restaurants Table:**
- Public restaurants viewable by everyone
- Authenticated users can create restaurants
- Owners can update their own restaurants
- Admins can manage all restaurants

**4. Reservations Table:**
- Users can view and manage their own reservations
- Restaurant staff can view reservations for their restaurant
- Admins can view all reservations

**5. Tables Table:**
- Restaurant staff can view tables for their restaurant
- Restaurant owners/managers can create/update tables
- Admins can manage all tables

**6. Payments Table:**
- Users can view their own payments
- Restaurant staff can view payments for their restaurant
- Admins can view all payments

**7. Stripe Processed Events Table:**
- Service role can select/insert (for webhook processing)
- Authenticated users can view events for their reservations

---

### Indexes

#### Performance Indexes

```sql
-- Reservations
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reservations_date_time 
  ON public.reservations(reservation_date, reservation_time);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reservations_user_status 
  ON public.reservations(user_id, status);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reservations_restaurant_date 
  ON public.reservations(restaurant_id, reservation_date);

-- Restaurants
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_restaurants_cuisine_rating 
  ON public.restaurants(cuisine, rating DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_restaurants_owner 
  ON public.restaurants(owner_id);

-- Restaurant Locations
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_restaurant_locations_city_state 
  ON public.restaurant_locations(city, state);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_restaurant_locations_restaurant 
  ON public.restaurant_locations(restaurant_id);

-- Tables
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tables_restaurant 
  ON public.tables(restaurant_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tables_capacity 
  ON public.tables(capacity);

-- Payments
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_payments_reservation 
  ON public.payments(reservation_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_payments_provider_intent 
  ON public.payments(provider_payment_intent_id);

-- Stripe Processed Events
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_stripe_processed_events_event_id 
  ON public.stripe_processed_events(event_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_stripe_processed_events_reservation_id 
  ON public.stripe_processed_events(reservation_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_stripe_processed_events_processed_at 
  ON public.stripe_processed_events(processed_at);
```

---

## STRIPE WEBHOOK IMPLEMENTATION

### Webhook Handler (Edge Function)

**File:** `supabase/functions/stripe-webhook/index.ts`

**Key Features:**
1. **Signature Verification:** Validates Stripe webhook signature to prevent spoofing
2. **Idempotency:** Uses `stripe_processed_events` table to prevent duplicate processing
3. **Event Types Handled:**
   - `payment_intent.succeeded` - Payment completed successfully
   - `payment_intent.payment_failed` - Payment failed
   - `charge.refunded` - Payment refunded
   - Other relevant Stripe events

**Implementation Highlights:**

```typescript
// Verify webhook signature
const event = stripe.webhooks.constructEvent(body, signature, webhookSecret);

// Idempotency check
const { data: existingEvent } = await supabaseAdmin
  .from("stripe_processed_events")
  .select("event_id")
  .eq("event_id", event.id)
  .single();

if (existingEvent) {
  // Skip already processed event
  return new Response(JSON.stringify({ received: true, alreadyProcessed: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" } 
  });
}

// Process payment_intent.succeeded
case "payment_intent.succeeded": {
  const paymentIntent = event.data.object as Stripe.PaymentIntent;
  
  // Extract metadata
  const metadata = paymentIntent.metadata || {};
  const entityType = metadata.entity_type || "reservation";
  const reservationId = metadata.reservation_id;
  const restaurantId = await getRestaurantId(supabaseAdmin, metadata);
  
  // Record payment
  await supabaseAdmin.from("payments").insert({
    provider_payment_intent_id: paymentIntent.id,
    restaurant_id: restaurantId,
    reservation_id: reservationId,
    amount: paymentIntent.amount,
    currency: paymentIntent.currency,
    status: 'succeeded',
    provider: 'stripe',
    completed_at: new Date().toISOString()
  });
  
  // Update reservation status
  await supabaseAdmin.from("reservations").update({
    status: 'confirmed'
  }).eq("id", reservationId);
  
  // Record processed event
  await supabaseAdmin.from("stripe_processed_events").insert({
    event_id: event.id,
    event_type: event.type,
    reservation_id: reservationId,
    metadata: metadata
  });
}
```

---

## PAYMENT FLOW IMPLEMENTATION

### Client-Side (StripePaymentForm.tsx)

**Key Methods:**

1. **createPaymentIntent():**
   - Called when user submits payment form
   - Invokes Supabase Edge Function `create-payment-intent`
   - Returns client secret for Stripe Elements

2. **confirmCardPayment():**
   - Uses `stripe.confirmCardPayment()` from @stripe/stripe-js
   - Handles card input from Stripe Elements
   - Processes payment with Stripe

**Implementation:**
```typescript
const createPaymentIntent = useCallback(async () => {
  const body = {
    amount: Math.round(amount * 100), // Convert to cents
    currency,
    restaurant_id: restaurantId,
    reservation_id: reservationId
  };
  
  const { data, error } = await supabase.functions.invoke(
    'create-payment-intent',
    { body }
  );
  
  if (error) throw error;
  setClientSecret(data.clientSecret);
});

const handleSubmit = async () => {
  if (!stripe || !elements || !clientSecret) return;
  
  const { error: confirmError, paymentIntent } = await stripe.confirmCardPayment(
    clientSecret,
    {
      payment_method: {
        card: elements.getElement(CardElement)!
      }
    }
  );
  
  if (confirmError) {
    toast.error(confirmError.message);
    return;
  }
  
  if (paymentIntent.status === 'succeeded') {
    onPaymentSuccess?.(paymentIntent);
  }
};
```

---

## ARCHITECTURE SUMMARY

### Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Frontend | React 18 + TypeScript | UI Framework |
| Frontend | Vite 7 | Build Tool |
| Frontend | React Router | Navigation |
| Frontend | TanStack Query | Server State Management |
| Frontend | shadcn/ui | UI Components |
| Frontend | Tailwind CSS | Styling |
| Backend | Supabase PostgreSQL | Database |
| Backend | Supabase Auth | Authentication |
| Backend | Supabase Edge Functions (Deno) | Serverless Functions |
| Backend | Supabase Realtime | Real-time Updates |
| Backend | Supabase Storage | File Storage |
| Payments | Stripe PaymentIntents | Card Processing |
| Payments | Stripe Elements | Card Input UI |
| Payments | Stripe Webhooks | Payment Confirmation |

### Data Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (React SPA)                            │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────┐  │
│  │  Booking Form    │    │  Payment Form   │    │  Dashboard   │  │
│  │  (Booking.tsx)   │    │ (StripePayment) │    │  (Admin.tsx) │  │
│  └────────┬────────┘    └────────┬────────┘    └──────┬──────┘  │
└───────────┼─────────────────────────┼───────────────────────┼──────────┘
            │                         │                       │
            ▼                         ▼                       ▼
┌─────────────────────────────────────────────────────────────────┐
│                      SUPABASE SERVICES                               │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────┐  │
│  │   REST API       │    │  Edge Functions  │    │  Realtime    │  │
│  │   (RLS Enforced) │    │ (Deno Runtime)  │    │  (WebSocket) │  │
│  └────────┬────────┘    └────────┬────────┘    └──────┬──────┘  │
│           │                         │                       │          │
│           ▼                         ▼                       ▼          │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                    POSTGRESQL DATABASE                         ││
│  │  - profiles, user_roles, restaurants, tables, reservations     ││
│  │  - payments, stripe_processed_events, payment_methods         ││
│  │  - reviews, loyalty_points, notifications, booking_audit_log   ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
            │                         │                       │
            ▼                         ▼                       ▼
┌─────────────────────────────────────────────────────────────────┐
│                      EXTERNAL SERVICES                              │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────┐  │
│  │   Stripe API     │    │  Email Provider  │    │  (Future)    │  │
│  │   (Payments)     │    │  (Notifications) │    │  SMS Gateway │  │
│  └─────────────────┘    └─────────────────┘    └─────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## FILE REFERENCES

### Source Code Locations

- **Frontend Pages:** `src/pages/`
- **Components:** `src/components/`
- **Hooks:** `src/hooks/`
- **API Types:** `src/api/types.ts`
- **Supabase Client:** `src/integrations/supabase/client.ts`
- **Supabase Types:** `src/integrations/supabase/types.ts`
- **Edge Functions:** `supabase/functions/`
- **Database Migrations:** `supabase/migrations/`
- **Payment Components:** `src/components/payment/`
- **Stripe Webhook:** `supabase/functions/stripe-webhook/index.ts`
- **Payment Form:** `src/components/payment/StripePaymentForm.tsx`

---

## EVIDENCE STATUS

| Item | Type | Status | Notes |
|------|------|--------|-------|
| Login Screenshot | Live Capture | ✅ Available | Saved to `/tmp/browser/figures/login.png` |
| Booking Flow | Live Capture | ⚠️ Not Captured | Requires authenticated session |
| Payment Flow | Live Capture | ⚠️ Not Captured | Requires Stripe test keys |
| Admin Dashboard | Live Capture | ⚠️ Not Captured | Requires admin authentication |
| Database Schema | Source Code | ✅ Complete | Extracted from migration files |
| Stripe Webhook | Source Code | ✅ Complete | Full implementation in Edge Function |
| Payment Form | Source Code | ✅ Complete | Stripe Elements integration |
| RLS Policies | Source Code | ✅ Complete | All policies documented |
| Functions | Source Code | ✅ Complete | Key functions extracted |
| Triggers | Source Code | ✅ Complete | Conflict prevention documented |

---

## NOTES

1. **Live Screenshots:** The login page screenshot was captured from the live development server. Other pages requiring authentication could not be captured in this environment without valid credentials and session management.

2. **Database Schema:** The complete schema was reconstructed from the Supabase migration files in the repository. All tables, indexes, functions, triggers, and RLS policies are documented as they exist in the source code.

3. **Payment Integration:** The Stripe integration uses PaymentIntents API with Stripe Elements for card input. Webhook handling includes idempotency checks to prevent duplicate processing.

4. **Security:** All database tables have Row-Level Security (RLS) enabled with appropriate policies. The schema includes security fixes for PII exposure and privilege escalation prevention.

5. **Performance:** Multiple indexes are created to optimize query performance, particularly for reservation lookups by date/time and restaurant.

---

*Document generated from live system inspection and source code analysis*
*Date: October 13, 2026*
*Project: Reservatoo - Restaurant Reservation and Table Management System*
