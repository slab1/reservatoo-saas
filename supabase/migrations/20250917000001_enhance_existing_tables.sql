-- Enhance profiles table
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS avatar_url TEXT,
    ADD COLUMN IF NOT EXISTS preferences JSONB DEFAULT '{}'::JSONB,
    ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS notification_preferences JSONB DEFAULT '{
        "email": true,
        "sms": true,
        "push": true
    }'::JSONB;

-- Enhance restaurants table
ALTER TABLE public.restaurants
    ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'UTC',
    ADD COLUMN IF NOT EXISTS booking_settings JSONB DEFAULT '{
        "min_party_size": 1,
        "max_party_size": 20,
        "booking_window_days": 30,
        "min_advance_hours": 1
    }'::JSONB,
    ADD COLUMN IF NOT EXISTS social_media_links JSONB DEFAULT '{}'::JSONB,
    ADD COLUMN IF NOT EXISTS amenities TEXT[] DEFAULT ARRAY[]::TEXT[],
    ADD COLUMN IF NOT EXISTS dress_code TEXT CHECK (dress_code IN ('casual', 'smart_casual', 'business_casual', 'formal')),
    ADD COLUMN IF NOT EXISTS parking_info TEXT,
    ADD COLUMN IF NOT EXISTS average_meal_duration INTERVAL DEFAULT '90 minutes'::INTERVAL,
    ADD COLUMN IF NOT EXISTS cancellation_policy JSONB DEFAULT '{
        "free_until": 24,
        "charge_percentage": 50
    }'::JSONB,
    ADD COLUMN IF NOT EXISTS deposit_required BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS auto_confirm_bookings BOOLEAN DEFAULT false;

-- Enhance tables table
ALTER TABLE public.tables
    ADD COLUMN IF NOT EXISTS table_type TEXT CHECK (table_type IN ('indoor', 'outdoor', 'private')),
    ADD COLUMN IF NOT EXISTS position_x INTEGER,
    ADD COLUMN IF NOT EXISTS position_y INTEGER,
    ADD COLUMN IF NOT EXISTS amenities TEXT[] DEFAULT ARRAY[]::TEXT[],
    ADD COLUMN IF NOT EXISTS is_combinable BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS min_party_size INTEGER DEFAULT 1,
    ADD COLUMN IF NOT EXISTS max_party_size INTEGER,
    ADD COLUMN IF NOT EXISTS shape TEXT CHECK (shape IN ('round', 'square', 'rectangular', 'oval')),
    ADD CONSTRAINT valid_party_size CHECK (min_party_size <= max_party_size);

-- Enhance reservations table
ALTER TABLE public.reservations
    ADD COLUMN IF NOT EXISTS booking_source TEXT DEFAULT 'website',
    ADD COLUMN IF NOT EXISTS estimated_duration INTERVAL DEFAULT '90 minutes'::INTERVAL,
    ADD COLUMN IF NOT EXISTS actual_arrival_time TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS actual_departure_time TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS deposit_amount DECIMAL(10,2),
    ADD COLUMN IF NOT EXISTS cancellation_reason TEXT,
    ADD COLUMN IF NOT EXISTS staff_notes TEXT,
    ADD COLUMN IF NOT EXISTS confirmation_code TEXT,
    ADD COLUMN IF NOT EXISTS reminder_sent BOOLEAN[] DEFAULT ARRAY[]::BOOLEAN[];

-- Enhance reviews table
ALTER TABLE public.reviews
    ADD COLUMN IF NOT EXISTS service_rating INTEGER CHECK (service_rating BETWEEN 1 AND 5),
    ADD COLUMN IF NOT EXISTS food_rating INTEGER CHECK (food_rating BETWEEN 1 AND 5),
    ADD COLUMN IF NOT EXISTS ambiance_rating INTEGER CHECK (ambiance_rating BETWEEN 1 AND 5),
    ADD COLUMN IF NOT EXISTS value_rating INTEGER CHECK (value_rating BETWEEN 1 AND 5),
    ADD COLUMN IF NOT EXISTS photos TEXT[] DEFAULT ARRAY[]::TEXT[],
    ADD COLUMN IF NOT EXISTS helpful_votes INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS verified_booking BOOLEAN DEFAULT false;

-- Add new indexes for performance
CREATE INDEX IF NOT EXISTS idx_reservations_restaurant_date ON public.reservations(restaurant_id, booking_date);
CREATE INDEX IF NOT EXISTS idx_reservations_customer_status ON public.reservations(customer_id, status);
CREATE INDEX IF NOT EXISTS idx_restaurants_cuisine_active ON public.restaurants(cuisine_type, is_active);
CREATE INDEX IF NOT EXISTS idx_restaurants_rating_price ON public.restaurants(rating, price_range);
CREATE INDEX IF NOT EXISTS idx_tables_restaurant_available ON public.tables(restaurant_id, is_available);
CREATE INDEX IF NOT EXISTS idx_reviews_restaurant_rating ON public.reviews(restaurant_id, rating);
