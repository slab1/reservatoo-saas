
-- Create special_events table for handling private dining and celebration requests
CREATE TABLE IF NOT EXISTS public.special_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
    location_id UUID REFERENCES public.restaurant_locations(id) ON DELETE SET NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    event_type TEXT NOT NULL,
    event_date DATE NOT NULL,
    event_time TIME NOT NULL,
    guest_count INTEGER NOT NULL,
    contact_name TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    event_details TEXT,
    dietary_requirements TEXT,
    special_services JSONB DEFAULT '{
        "privateSpace": false,
        "customMenu": false,
        "audioVisual": false,
        "decorations": false,
        "entertainment": false
    }'::JSONB,
    deposit_amount DECIMAL(10, 2) DEFAULT 0.00,
    quote_estimate DECIMAL(10, 2),
    status TEXT NOT NULL DEFAULT 'pending', -- pending, confirmed, cancelled, completed
    payment_status TEXT NOT NULL DEFAULT 'unpaid', -- unpaid, deposit_paid, fully_paid
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.special_events ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Special events are viewable by the user who created them" 
    ON public.special_events FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Special events are viewable by restaurant admins" 
    ON public.special_events FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM public.restaurants r 
            WHERE r.id = special_events.restaurant_id AND r.admin_id = auth.uid()
        )
    );

CREATE POLICY "Users can create special event requests" 
    ON public.special_events FOR INSERT 
    WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can update their own special event requests" 
    ON public.special_events FOR UPDATE 
    USING (auth.uid() = user_id);

-- Add audit logging
SELECT audit.enable_tracking('public.special_events'::regclass);
