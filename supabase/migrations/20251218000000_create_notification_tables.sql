-- Create notification-related tables for enhanced notification system

-- Push notification subscriptions table
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL, -- References auth.users(id) but using customer_id for consistency
    subscription JSONB NOT NULL, -- Web Push API subscription object
    user_agent TEXT,
    endpoint TEXT GENERATED ALWAYS AS ((subscription->>'endpoint')::TEXT) STORED,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(customer_id, endpoint)
);

-- In-app notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL, -- References auth.users(id) but using customer_id for consistency
    type TEXT NOT NULL CHECK (type IN (
        'reservation_confirmed',
        'reservation_cancelled',
        'table_ready',
        'special_offer',
        'review_response',
        'new_booking',
        'reservation_reminder',
        'system_announcement'
    )),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    data JSONB DEFAULT '{}'::JSONB,
    read BOOLEAN DEFAULT false,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    expires_at TIMESTAMPTZ -- Optional expiration for time-sensitive notifications
);

-- Email notifications table
CREATE TABLE IF NOT EXISTS public.email_notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    recipient_email TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN (
        'booking_confirmation',
        'reservation_reminder',
        'booking_cancellation',
        'special_offer',
        'newsletter',
        'system_notification'
    )),
    subject TEXT NOT NULL,
    template TEXT, -- Template name for email service
    email_data JSONB DEFAULT '{}'::JSONB, -- Template variables and content
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending',
        'processing',
        'sent',
        'delivered',
        'failed',
        'bounced'
    )),
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    error_message TEXT,
    provider_message_id TEXT, -- From email service provider
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- SMS notifications table
CREATE TABLE IF NOT EXISTS public.sms_notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    phone_number TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN (
        'booking_confirmation',
        'reservation_reminder',
        'booking_cancellation',
        'table_ready',
        'system_alert'
    )),
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending',
        'processing',
        'sent',
        'delivered',
        'failed'
    )),
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    error_message TEXT,
    provider_message_id TEXT, -- From SMS service provider
    cost DECIMAL(5,4), -- Cost of SMS in USD
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Notification preferences table
CREATE TABLE IF NOT EXISTS public.notification_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email_enabled BOOLEAN DEFAULT true,
    sms_enabled BOOLEAN DEFAULT false,
    push_enabled BOOLEAN DEFAULT true,
    booking_confirmations BOOLEAN DEFAULT true,
    reservation_reminders BOOLEAN DEFAULT true,
    special_offers BOOLEAN DEFAULT true,
    system_notifications BOOLEAN DEFAULT true,
    marketing_emails BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(customer_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user_id ON public.push_subscriptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_endpoint ON public.push_subscriptions(endpoint);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(customer_id);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON public.notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_expires_at ON public.notifications(expires_at) WHERE expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_email_notifications_user_id ON public.email_notifications(customer_id);
CREATE INDEX IF NOT EXISTS idx_email_notifications_status ON public.email_notifications(status);
CREATE INDEX IF NOT EXISTS idx_email_notifications_type ON public.email_notifications(type);
CREATE INDEX IF NOT EXISTS idx_email_notifications_created_at ON public.email_notifications(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sms_notifications_user_id ON public.sms_notifications(customer_id);
CREATE INDEX IF NOT EXISTS idx_sms_notifications_status ON public.sms_notifications(status);
CREATE INDEX IF NOT EXISTS idx_sms_notifications_type ON public.sms_notifications(type);
CREATE INDEX IF NOT EXISTS idx_sms_notifications_created_at ON public.sms_notifications(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notification_preferences_user_id ON public.notification_preferences(customer_id);

-- Row Level Security (RLS) policies

-- Push subscriptions: Users can only see/modify their own subscriptions
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own push subscriptions"
ON public.push_subscriptions
FOR SELECT
USING (auth.uid() = customer_id);

CREATE POLICY "Users can insert their own push subscriptions"
ON public.push_subscriptions
FOR INSERT
WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Users can update their own push subscriptions"
ON public.push_subscriptions
FOR UPDATE
USING (auth.uid() = customer_id);

CREATE POLICY "Users can delete their own push subscriptions"
ON public.push_subscriptions
FOR DELETE
USING (auth.uid() = customer_id);

-- Notifications: Users can only see their own notifications
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications"
ON public.notifications
FOR SELECT
USING (auth.uid() = customer_id);

CREATE POLICY "System can insert notifications for users"
ON public.notifications
FOR INSERT
WITH CHECK (true); -- Allow system/admin to create notifications

CREATE POLICY "Users can update their own notifications"
ON public.notifications
FOR UPDATE
USING (auth.uid() = customer_id);

-- Email notifications: Users can view their own, system can create
ALTER TABLE public.email_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own email notifications"
ON public.email_notifications
FOR SELECT
USING (auth.uid() = customer_id);

CREATE POLICY "System can insert email notifications"
ON public.email_notifications
FOR INSERT
WITH CHECK (true);

CREATE POLICY "System can update email notification status"
ON public.email_notifications
FOR UPDATE
USING (true); -- Allow system to update delivery status

-- SMS notifications: Users can view their own, system can create
ALTER TABLE public.sms_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own SMS notifications"
ON public.sms_notifications
FOR SELECT
USING (auth.uid() = customer_id);

CREATE POLICY "System can insert SMS notifications"
ON public.sms_notifications
FOR INSERT
WITH CHECK (true);

CREATE POLICY "System can update SMS notification status"
ON public.sms_notifications
FOR UPDATE
USING (true); -- Allow system to update delivery status

-- Notification preferences: Users can only manage their own
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notification preferences"
ON public.notification_preferences
FOR SELECT
USING (auth.uid() = customer_id);

CREATE POLICY "Users can insert their own notification preferences"
ON public.notification_preferences
FOR INSERT
WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Users can update their own notification preferences"
ON public.notification_preferences
FOR UPDATE
USING (auth.uid() = customer_id);

-- Functions for notification management

-- Function to clean up expired notifications
CREATE OR REPLACE FUNCTION public.cleanup_expired_notifications()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.notifications
    WHERE expires_at IS NOT NULL AND expires_at < now();

    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$;

-- Function to mark notifications as read
CREATE OR REPLACE FUNCTION public.mark_notifications_read(user_uuid UUID, notification_ids UUID[])
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    updated_count INTEGER;
BEGIN
    UPDATE public.notifications
    SET read = true, read_at = now()
    WHERE id = ANY(notification_ids)
    AND customer_id = user_uuid
    AND read = false;

    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RETURN updated_count;
END;
$$;

-- Function to get unread notification count
CREATE OR REPLACE FUNCTION public.get_unread_notification_count(user_uuid UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    unread_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO unread_count
    FROM public.notifications
    WHERE customer_id = user_uuid
    AND read = false
    AND (expires_at IS NULL OR expires_at > now());

    RETURN unread_count;
END;
$$;

-- Function to create notification preference defaults for new users
CREATE OR REPLACE FUNCTION public.create_default_notification_preferences()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO public.notification_preferences (customer_id)
    VALUES (NEW.id)
    ON CONFLICT (customer_id) DO NOTHING;

    RETURN NEW;
END;
$$;

-- Trigger to create default notification preferences for new users
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.create_default_notification_preferences();

-- Comments for documentation
COMMENT ON TABLE public.push_subscriptions IS 'Stores Web Push API subscriptions for browser notifications';
COMMENT ON TABLE public.notifications IS 'In-app notifications for users';
COMMENT ON TABLE public.email_notifications IS 'Email notification delivery tracking';
COMMENT ON TABLE public.sms_notifications IS 'SMS notification delivery tracking';
COMMENT ON TABLE public.notification_preferences IS 'User preferences for notification delivery methods';
