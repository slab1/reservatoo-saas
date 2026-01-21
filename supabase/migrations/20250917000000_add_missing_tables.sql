-- Create time_slots table
CREATE TABLE public.time_slots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    capacity INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT valid_time_range CHECK (start_time < end_time)
);

-- Create restaurant_staff table
CREATE TABLE public.restaurant_staff (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('manager', 'host', 'server', 'chef')),
    start_date DATE NOT NULL,
    end_date DATE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT valid_date_range CHECK (start_date <= end_date OR end_date IS NULL)
);

-- Create waitlist table
CREATE TABLE IF NOT EXISTS public.waitlist (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES public.profiles(id),
    party_size INTEGER NOT NULL CHECK (party_size > 0),
    status TEXT NOT NULL CHECK (status IN ('waiting', 'seated', 'cancelled', 'no_show')),
    quoted_wait_time INTEGER, -- in minutes
    join_time TIMESTAMPTZ DEFAULT now(),
    seated_time TIMESTAMPTZ,
    notes TEXT,
    phone_number TEXT,
    notification_sent BOOLEAN DEFAULT false
);

-- Create booking_audit_log table
CREATE TABLE public.booking_audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID REFERENCES public.reservations(id) ON DELETE CASCADE,
    changed_by UUID REFERENCES auth.users(id),
    change_type TEXT NOT NULL CHECK (change_type IN ('created', 'updated', 'cancelled', 'seated', 'completed')),
    old_data JSONB,
    new_data JSONB,
    changed_at TIMESTAMPTZ DEFAULT now()
);

-- Create notifications table
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('booking_confirmation', 'reminder', 'cancellation', 'waitlist_update', 'review_request')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    data JSONB,
    read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Create restaurant_settings table
CREATE TABLE public.restaurant_settings (
    restaurant_id UUID PRIMARY KEY REFERENCES public.restaurants(id) ON DELETE CASCADE,
    booking_window_days INTEGER NOT NULL DEFAULT 30,
    min_advance_booking_hours INTEGER NOT NULL DEFAULT 1,
    max_party_size INTEGER NOT NULL DEFAULT 20,
    default_seating_duration INTEGER NOT NULL DEFAULT 90,
    auto_confirm_limit INTEGER,
    require_deposit BOOLEAN DEFAULT false,
    deposit_amount DECIMAL(10,2),
    cancellation_policy JSONB,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create availability_rules table
CREATE TABLE public.availability_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    rule_type TEXT NOT NULL CHECK (rule_type IN ('blackout', 'special_hours', 'capacity_modifier')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    modification JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT valid_date_range CHECK (start_date <= end_date)
);

-- Create table_combinations table
CREATE TABLE public.table_combinations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    table_ids UUID[] NOT NULL,
    min_party_size INTEGER NOT NULL,
    max_party_size INTEGER NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT valid_party_size CHECK (min_party_size <= max_party_size)
);

-- Create customer_preferences table
CREATE TABLE public.customer_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    seating_preference TEXT[] DEFAULT ARRAY[]::TEXT[],
    dietary_restrictions TEXT[] DEFAULT ARRAY[]::TEXT[],
    special_occasions JSONB DEFAULT '{}'::JSONB,
    favorite_cuisines TEXT[] DEFAULT ARRAY[]::TEXT[],
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create loyalty_programs table
CREATE TABLE public.loyalty_programs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    points_per_visit INTEGER NOT NULL DEFAULT 1,
    points_per_spend DECIMAL(10,2) NOT NULL DEFAULT 0,
    reward_tiers JSONB NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add indexes for performance
CREATE INDEX idx_time_slots_restaurant_availability ON public.time_slots(restaurant_id, day_of_week);
CREATE INDEX idx_restaurant_staff_restaurant ON public.restaurant_staff(restaurant_id);
CREATE INDEX idx_waitlist_restaurant_status ON public.waitlist(restaurant_id, status);
CREATE INDEX idx_booking_audit_log_booking ON public.booking_audit_log(booking_id);
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id) WHERE NOT read;
CREATE INDEX idx_availability_rules_restaurant_dates ON public.availability_rules(restaurant_id, start_date, end_date);
CREATE INDEX idx_customer_preferences_customer ON public.customer_preferences(customer_id);
CREATE INDEX idx_loyalty_programs_restaurant ON public.loyalty_programs(restaurant_id);
