
-- Migration to support menu item ordering within reservations for inventory depletion
CREATE TABLE IF NOT EXISTS public.reservation_order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reservation_id UUID NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
    menu_item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price DECIMAL(10,2) NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_reservation_order_items_reservation_id ON public.reservation_order_items(reservation_id);

-- Enable RLS
ALTER TABLE public.reservation_order_items ENABLE ROW LEVEL SECURITY;

-- Policies
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Restaurant owners can manage order items' AND tablename = 'reservation_order_items') THEN
        CREATE POLICY "Restaurant owners can manage order items" ON public.reservation_order_items
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM public.reservations r
                JOIN public.restaurants res ON res.id = r.restaurant_id
                WHERE r.id = reservation_order_items.reservation_id
                AND res.admin_id = auth.uid()
            )
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Customers can view their own order items' AND tablename = 'reservation_order_items') THEN
        CREATE POLICY "Customers can view their own order items" ON public.reservation_order_items
        FOR SELECT USING (
            EXISTS (
                SELECT 1 FROM public.reservations r
                WHERE r.id = reservation_order_items.reservation_id
                AND r.customer_id = auth.uid()
            )
        );
    END IF;
END $$;
