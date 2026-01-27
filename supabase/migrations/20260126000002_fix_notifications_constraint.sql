-- Migration to fix notifications table check constraint and column consistency
DO $$ 
DECLARE
    constraint_record RECORD;      
BEGIN
    -- 1. Ensure the notifications table has all necessary columns
    -- Some migrations use user_id, others use customer_id. We'll support both for now to avoid breaking existing code.
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'customer_id') THEN
        ALTER TABLE public.notifications ADD COLUMN customer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'user_id') THEN
        ALTER TABLE public.notifications ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;

    -- 2. Consolidate notification types in the check constraint
    -- First, drop any existing check constraints on the 'type' column
    FOR constraint_record IN 
        SELECT tc.constraint_name 
        FROM information_schema.table_constraints tc
        JOIN information_schema.constraint_column_usage ccu ON tc.constraint_name = ccu.constraint_name
        WHERE tc.table_name = 'notifications' 
        AND tc.constraint_type = 'CHECK'
        AND ccu.column_name = 'type'
    LOOP
        EXECUTE 'ALTER TABLE public.notifications DROP CONSTRAINT ' || quote_ident(constraint_record.constraint_name);
    END LOOP;

    -- 3. Apply the new comprehensive check constraint
    ALTER TABLE public.notifications 
    ADD CONSTRAINT notifications_type_check 
    CHECK (type IN (
        'booking_confirmation',
        'reservation_confirmed',
        'reservation_cancelled',
        'reservation_reminder',
        'reminder',
        'cancellation',
        'waitlist_update',
        'table_ready',
        'special_offer',
        'review_request',
        'review_response',
        'new_booking',
        'system_announcement',
        'system_notification',
        'system_alert'
    ));

    -- 4. Ensure RLS is enabled and policies are correct
    ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
    CREATE POLICY "Users can view their own notifications" ON public.notifications
        FOR SELECT TO authenticated
        USING (auth.uid() = user_id OR auth.uid() = customer_id);

    DROP POLICY IF EXISTS "System can create notifications for users" ON public.notifications;
    CREATE POLICY "System can create notifications for users" ON public.notifications
        FOR INSERT TO authenticated
        WITH CHECK (true);

    DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
    CREATE POLICY "Users can update their own notifications" ON public.notifications
        FOR UPDATE TO authenticated
        USING (auth.uid() = user_id OR auth.uid() = customer_id);

END $$;
