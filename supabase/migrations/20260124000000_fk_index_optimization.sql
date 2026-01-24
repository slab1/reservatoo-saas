-- Comprehensive Foreign Key and Index Optimization Audit
-- This migration addresses missing indexes on foreign key columns, 
-- consolidates inconsistent waitlist tables, and ensures data integrity.

-- 1. ADD MISSING INDEXES FOR PERFORMANCE
-- These indexes target columns used in foreign key constraints to optimize join operations and lookups.
-- We use DO blocks to ensure table existence before creating indexes.

DO $$
BEGIN
    -- Reservations table optimizations
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'reservations' AND table_schema = 'public') THEN
        IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_reservations_location_id') THEN
            CREATE INDEX idx_reservations_location_id ON public.reservations(restaurant_location_id);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_reservations_table_id') THEN
            CREATE INDEX idx_reservations_table_id ON public.reservations(table_id);
        END IF;
    END IF;

    -- Restaurant relationships
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'restaurant_locations' AND table_schema = 'public') THEN
        IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_restaurant_locations_restaurant_id') THEN
            CREATE INDEX idx_restaurant_locations_restaurant_id ON public.restaurant_locations(restaurant_id);
        END IF;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tables' AND table_schema = 'public') THEN
        IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_tables_location_id') THEN
            CREATE INDEX idx_tables_location_id ON public.tables(restaurant_location_id);
        END IF;
    END IF;

    -- Loyalty system
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'loyalty_redemptions' AND table_schema = 'public') THEN
        IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_loyalty_redemptions_reward_id') THEN
            CREATE INDEX idx_loyalty_redemptions_reward_id ON public.loyalty_redemptions(reward_id);
        END IF;
    END IF;

    -- Partnership system
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'partner_restaurants' AND table_schema = 'public') THEN
        IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_partner_restaurants_partner_id') THEN
            CREATE INDEX idx_partner_restaurants_partner_id ON public.partner_restaurants(partner_id);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_partner_restaurants_restaurant_id') THEN
            CREATE INDEX idx_partner_restaurants_restaurant_id ON public.partner_restaurants(restaurant_id);
        END IF;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'restaurant_partners' AND table_schema = 'public') THEN
        IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_restaurant_partners_subscription_plan_id') THEN
            CREATE INDEX idx_restaurant_partners_subscription_plan_id ON public.restaurant_partners(subscription_plan_id);
        END IF;
    END IF;

    -- Audit logs
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'booking_audit_log' AND table_schema = 'public') THEN
        IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_booking_audit_log_changed_by') THEN
            CREATE INDEX idx_booking_audit_log_changed_by ON public.booking_audit_log(changed_by);
        END IF;
    END IF;
END $$;

-- 2. CONSOLIDATE WAITLIST TABLES
-- We have both 'waitlist' and 'waitlist_entries'. Consolidating to 'waitlist_entries'.

DO $$ 
BEGIN
    -- Only proceed if waitlist_entries exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'waitlist_entries' AND table_schema = 'public') THEN
        -- Add missing columns to waitlist_entries from waitlist if they don't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'waitlist_entries' AND column_name = 'notes') THEN
            ALTER TABLE public.waitlist_entries ADD COLUMN notes TEXT;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'waitlist_entries' AND column_name = 'notification_sent') THEN
            ALTER TABLE public.waitlist_entries ADD COLUMN notification_sent BOOLEAN DEFAULT false;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'waitlist_entries' AND column_name = 'seated_time') THEN
            ALTER TABLE public.waitlist_entries ADD COLUMN seated_time TIMESTAMPTZ;
        END IF;

        -- Migrate data from 'waitlist' to 'waitlist_entries' if 'waitlist' exists
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'waitlist' AND table_schema = 'public') THEN
            INSERT INTO public.waitlist_entries (
                restaurant_id, 
                customer_id, 
                party_size, 
                status, 
                estimated_wait_time, 
                created_at, 
                seated_time, 
                notes, 
                phone, 
                notification_sent
            )
            SELECT 
                restaurant_id, 
                customer_id, 
                party_size, 
                status, 
                quoted_wait_time, 
                join_time, 
                seated_time, 
                notes, 
                phone_number, 
                notification_sent
            FROM public.waitlist
            ON CONFLICT DO NOTHING;

            -- Drop the redundant waitlist table
            DROP TABLE public.waitlist;
        END IF;
    END IF;
END $$;

-- 3. ENSURE DATA INTEGRITY FOR AUDIT LOGS
-- Adding formal foreign key for waitlist_entries_audit if the table exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'waitlist_entries_audit' AND table_schema = 'public') THEN
        -- Add index for the audit log entry_id
        IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_waitlist_entries_audit_entry_id') THEN
            CREATE INDEX idx_waitlist_entries_audit_entry_id ON public.waitlist_entries_audit(entry_id);
        END IF;

        -- Add formal FK if it doesn't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_waitlist_entries_audit_entry') THEN
            ALTER TABLE public.waitlist_entries_audit 
            ADD CONSTRAINT fk_waitlist_entries_audit_entry 
            FOREIGN KEY (entry_id) REFERENCES public.waitlist_entries(id) ON DELETE CASCADE;
        END IF;
    END IF;
END $$;

-- 4. CLEAN UP DUPLICATE FOREIGN KEYS (SECONDARY CHECK)
-- Although a previous migration exists, we ensure menu_items is clean.
DO $$
BEGIN
    -- Ensure only ONE fk exists for menu_items -> menu_categories
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_menu_items_category_id_ref_menu_categories') THEN
        ALTER TABLE public.menu_items DROP CONSTRAINT fk_menu_items_category_id_ref_menu_categories;
    END IF;
END $$;
