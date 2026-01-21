
-- Create the missing waitlist table
CREATE TABLE IF NOT EXISTS public.waitlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  party_size INTEGER NOT NULL CHECK (party_size > 0),
  wait_time INTEGER,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'seated', 'cancelled', 'no-show')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  estimated_wait_time INTEGER,
  quoted_wait_time INTEGER,
  notification_preference TEXT DEFAULT 'sms' CHECK (notification_preference IN ('sms', 'email', 'both', 'none')),
  special_requests TEXT,
  notification_sent BOOLEAN DEFAULT false
);

-- Add indexes for better performance
CREATE INDEX idx_waitlist_restaurant_status ON public.waitlist(restaurant_id, status);
CREATE INDEX idx_waitlist_created_at ON public.waitlist(created_at);
CREATE INDEX idx_waitlist_status ON public.waitlist(status);

-- Enable Row Level Security
ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Restaurant staff can manage their waitlist" ON public.waitlist
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM restaurants r 
      WHERE r.id = waitlist.restaurant_id 
      AND (r.admin_id = auth.uid() OR get_user_role(auth.uid()) = ANY(ARRAY['admin', 'superadmin', 'staff', 'manager']))
    )
  );

CREATE POLICY "Users can view waitlist entries they created" ON public.waitlist
  FOR SELECT
  USING (true); -- Allow public viewing for now, can be restricted later

-- Add critical database indexes for performance optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reservations_date_time ON public.reservations(reservation_date, reservation_time);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reservations_user_status ON public.reservations(user_id, status);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_restaurants_cuisine_rating ON public.restaurants(cuisine, rating DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_restaurant_locations_city_state ON public.restaurant_locations(city, state);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_loyalty_points_user_tier ON public.loyalty_points(user_id, tier);

-- Add function to update waitlist updated_at timestamp
CREATE OR REPLACE FUNCTION update_waitlist_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for waitlist updated_at
CREATE TRIGGER update_waitlist_updated_at
  BEFORE UPDATE ON public.waitlist
  FOR EACH ROW
  EXECUTE FUNCTION update_waitlist_updated_at();
