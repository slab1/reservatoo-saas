-- Migration: Create reservation_order_items table
-- Date: 2026-05-01
-- Purpose: Fix missing table referenced in diagnostics

CREATE TABLE IF NOT EXISTS public.reservation_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id UUID REFERENCES public.reservations(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  item_description TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.reservation_order_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own reservation order items"
  ON public.reservation_order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.reservations r
      WHERE r.id = reservation_order_items.reservation_id
      AND r.user_id = auth.uid()
    )
  );

CREATE POLICY "Restaurant staff can view reservation order items for their restaurant"
  ON public.reservation_order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.reservations r
      JOIN public.restaurant_staff rs ON rs.restaurant_id = r.restaurant_id
      WHERE r.id = reservation_order_items.reservation_id
      AND rs.user_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated users can insert reservation order items"
  ON public.reservation_order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.reservations r
      WHERE r.id = reservation_order_items.reservation_id
      AND r.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own reservation order items"
  ON public.reservation_order_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.reservations r
      WHERE r.id = reservation_order_items.reservation_id
      AND r.user_id = auth.uid()
    )
  );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_reservation_order_items_reservation_id ON public.reservation_order_items(reservation_id);
CREATE INDEX IF NOT EXISTS idx_reservation_order_items_order_id ON public.reservation_order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_reservation_order_items_status ON public.reservation_order_items(status);
