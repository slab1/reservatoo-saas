
-- Migration to add special_event_order_items table and enhance special_events
-- This allows linking menu items to special events for inventory tracking

-- 1. Create special_event_order_items table
CREATE TABLE IF NOT EXISTS public.special_event_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    special_event_id UUID NOT NULL REFERENCES public.special_events(id) ON DELETE CASCADE,
    menu_item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price DECIMAL(10, 2) NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Add internal_notes to special_events if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'special_events' AND column_name = 'internal_notes') THEN
        ALTER TABLE public.special_events ADD COLUMN internal_notes TEXT;
    END IF;
END $$;

-- 3. Enable RLS
ALTER TABLE public.special_event_order_items ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS Policies
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Special event order items are viewable by everyone' AND tablename = 'special_event_order_items') THEN
        CREATE POLICY "Special event order items are viewable by everyone" ON public.special_event_order_items
        FOR SELECT USING (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Restaurant owners can manage event order items' AND tablename = 'special_event_order_items') THEN
        CREATE POLICY "Restaurant owners can manage event order items" ON public.special_event_order_items
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM public.special_events se
                JOIN public.restaurants r ON r.id = se.restaurant_id
                WHERE se.id = special_event_order_items.special_event_id
                AND r.admin_id = auth.uid()
            )
        );
    END IF;
END $$;

-- 5. Add Indexes
CREATE INDEX IF NOT EXISTS idx_special_event_order_items_event_id ON public.special_event_order_items(special_event_id);
CREATE INDEX IF NOT EXISTS idx_special_event_order_items_menu_item_id ON public.special_event_order_items(menu_item_id);
