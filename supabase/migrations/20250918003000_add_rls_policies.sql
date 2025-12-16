-- Allow users to insert their own reservations
CREATE POLICY "Users can insert their own reservations" ON public.reservations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow users to update/cancel their own reservations
CREATE POLICY "Users can update their own reservations" ON public.reservations
  FOR UPDATE USING (auth.uid() = user_id);

-- Allow staff to update reservations for their restaurant
CREATE POLICY "Staff can update restaurant reservations" ON public.reservations
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.restaurant_staff s
      WHERE s.user_id = auth.uid() AND s.restaurant_id = reservations.restaurant_id
    )
  );

-- Allow users to insert reviews for their own reservations
CREATE POLICY "Users can insert reviews for their reservations" ON public.reviews
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.reservations r
      WHERE r.id = reviews.reservation_id AND r.user_id = auth.uid()
    )
  );

-- Allow users to update/delete their own reviews
CREATE POLICY "Users can update their own reviews" ON public.reviews
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own reviews" ON public.reviews
  FOR DELETE USING (auth.uid() = user_id);

-- Allow users to insert into waitlist for themselves
CREATE POLICY "Users can join waitlist" ON public.waitlist
  FOR INSERT WITH CHECK (auth.uid() = customer_id);

-- Allow users to view and update their own customer preferences
CREATE POLICY "Users can view their own preferences" ON public.customer_preferences
  FOR SELECT USING (auth.uid() = customer_id);
CREATE POLICY "Users can update their own preferences" ON public.customer_preferences
  FOR UPDATE USING (auth.uid() = customer_id);

-- Allow users to view their own loyalty programs and points
CREATE POLICY "Users can view their own loyalty programs" ON public.loyalty_programs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.id = loyalty_programs.restaurant_id
    )
  );

-- Allow staff to manage table combinations for their restaurant
CREATE POLICY "Staff can manage table combinations" ON public.table_combinations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurant_staff s
      WHERE s.user_id = auth.uid() AND s.restaurant_id = table_combinations.restaurant_id
    )
  );
-- Enable RLS for main tables
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.table_combinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_programs ENABLE ROW LEVEL SECURITY;

-- Example: Only allow users to see their own reservations
CREATE POLICY "Users can view their own reservations" ON public.reservations
  FOR SELECT USING (auth.uid() = user_id);

-- Example: Staff can view reservations for their restaurant
CREATE POLICY "Staff can view restaurant reservations" ON public.reservations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurant_staff s
      WHERE s.user_id = auth.uid() AND s.restaurant_id = reservations.restaurant_id
    )
  );

-- Example: Admins can view all reservations
CREATE POLICY "Admins can view all reservations" ON public.reservations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- Example: Only allow users to update their own profiles
CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Example: Only allow users to see their own notifications
CREATE POLICY "Users can view their own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

-- Example: Staff can update waitlist for their restaurant
CREATE POLICY "Staff can update waitlist" ON public.waitlist
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.restaurant_staff s
      WHERE s.user_id = auth.uid() AND s.restaurant_id = waitlist.restaurant_id
    )
  );

-- Example: Only allow admins to view audit logs
CREATE POLICY "Admins can view audit logs" ON public.booking_audit_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- Example: Time-based access control (e.g., reservations only visible after a certain date)
CREATE POLICY "Bookings visible after 2024-01-01" ON public.reservations
  FOR SELECT USING (reservation_date >= DATE '2024-01-01');
