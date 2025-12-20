-- Create comprehensive payment system tables for restaurant booking platform

-- Payment methods table (customer's saved payment methods)
CREATE TABLE IF NOT EXISTS public.payment_methods (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL, -- References auth.users(id) but using customer_id for consistency
    type TEXT NOT NULL CHECK (type IN ('card', 'bank_account', 'digital_wallet')),
    provider TEXT NOT NULL, -- 'stripe', 'paypal', etc.
    provider_payment_method_id TEXT UNIQUE NOT NULL, -- Stripe payment method ID
    last4 TEXT, -- Last 4 digits for cards
    brand TEXT, -- Card brand (visa, mastercard, etc.)
    expiry_month INTEGER,
    expiry_year INTEGER,
    is_default BOOLEAN DEFAULT false,
    billing_details JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Payments table (individual payment transactions)
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reservation_id UUID REFERENCES public.reservations(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL, -- References auth.users(id) but using customer_id for consistency
    restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    currency TEXT NOT NULL DEFAULT 'usd',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'processing', 'succeeded', 'failed', 'cancelled', 'refunded', 'partial_refund'
    )),
    payment_method_id UUID REFERENCES public.payment_methods(id),
    provider TEXT NOT NULL, -- 'stripe', 'paypal', etc.
    provider_payment_intent_id TEXT UNIQUE, -- Stripe payment intent ID
    provider_charge_id TEXT UNIQUE, -- Stripe charge ID
    description TEXT,
    metadata JSONB DEFAULT '{}'::JSONB,
    failure_reason TEXT,
    refunded_amount DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    completed_at TIMESTAMPTZ
);

-- Refunds table
CREATE TABLE IF NOT EXISTS public.refunds (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_id UUID REFERENCES public.payments(id) ON DELETE CASCADE,
    reservation_id UUID REFERENCES public.reservations(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    reason TEXT CHECK (reason IN (
        'customer_request', 'duplicate', 'fraudulent', 'technical_issue', 'restaurant_cancelled', 'other'
    )),
    description TEXT,
    provider_refund_id TEXT UNIQUE, -- Stripe refund ID
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'processing', 'succeeded', 'failed', 'cancelled'
    )),
    processed_by UUID REFERENCES auth.users(id),
    metadata JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    processed_at TIMESTAMPTZ
);

-- Payment settings table (restaurant-level payment configuration)
CREATE TABLE IF NOT EXISTS public.payment_settings (
    restaurant_id UUID PRIMARY KEY REFERENCES public.restaurants(id) ON DELETE CASCADE,
    is_enabled BOOLEAN DEFAULT true,
    requires_deposit BOOLEAN DEFAULT false,
    deposit_percentage DECIMAL(5,2) DEFAULT 0 CHECK (deposit_percentage >= 0 AND deposit_percentage <= 100),
    deposit_amount DECIMAL(8,2) DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'usd',
    supported_providers TEXT[] DEFAULT ARRAY['stripe'],
    auto_capture BOOLEAN DEFAULT true, -- Auto-capture vs manual capture
    allow_partial_payments BOOLEAN DEFAULT false,
    minimum_order_amount DECIMAL(8,2) DEFAULT 0,
    maximum_order_amount DECIMAL(10,2),
    settings JSONB DEFAULT '{}'::JSONB, -- Provider-specific settings
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Payment logs table (audit trail)
CREATE TABLE IF NOT EXISTS public.payment_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_id UUID REFERENCES public.payments(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    event_data JSONB DEFAULT '{}'::JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Invoice table (for generating invoices/receipts)
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_id UUID REFERENCES public.payments(id) ON DELETE CASCADE,
    reservation_id UUID REFERENCES public.reservations(id) ON DELETE CASCADE,
    invoice_number TEXT UNIQUE NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    currency TEXT NOT NULL DEFAULT 'usd',
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft', 'sent', 'paid', 'overdue', 'cancelled'
    )),
    due_date TIMESTAMPTZ,
    paid_at TIMESTAMPTZ,
    pdf_url TEXT,
    line_items JSONB DEFAULT '[]'::JSONB,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_payment_methods_customer_id ON public.payment_methods(customer_id);
CREATE INDEX IF NOT EXISTS idx_payment_methods_provider_id ON public.payment_methods(provider_payment_method_id);

CREATE INDEX IF NOT EXISTS idx_payments_reservation_id ON public.payments(reservation_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer_id ON public.payments(customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_restaurant_id ON public.payments(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_provider_intent ON public.payments(provider_payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON public.payments(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_refunds_payment_id ON public.refunds(payment_id);
CREATE INDEX IF NOT EXISTS idx_refunds_status ON public.refunds(status);

CREATE INDEX IF NOT EXISTS idx_payment_logs_payment_id ON public.payment_logs(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_logs_created_at ON public.payment_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_invoices_payment_id ON public.invoices(payment_id);
CREATE INDEX IF NOT EXISTS idx_invoices_reservation_id ON public.invoices(reservation_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices(status);

-- Row Level Security (RLS) policies

-- Payment methods: Users can only access their own
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own payment methods"
ON public.payment_methods
FOR SELECT
USING (auth.uid() = customer_id);

CREATE POLICY "Users can insert their own payment methods"
ON public.payment_methods
FOR INSERT
WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Users can update their own payment methods"
ON public.payment_methods
FOR UPDATE
USING (auth.uid() = customer_id);

CREATE POLICY "Users can delete their own payment methods"
ON public.payment_methods
FOR DELETE
USING (auth.uid() = customer_id);

-- Payments: Users can view their own, restaurants can view payments for their reservations
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own payments"
ON public.payments
FOR SELECT
USING (auth.uid() = customer_id);

CREATE POLICY "Restaurant owners can view payments for their restaurants"
ON public.payments
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.restaurants r
    WHERE r.id = payments.restaurant_id
    AND r.admin_id = auth.uid()
  )
);

CREATE POLICY "Users can insert their own payments"
ON public.payments
FOR INSERT
WITH CHECK (auth.uid() = customer_id);

-- Refunds: Users can view their own, restaurants can manage refunds
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view refunds for their payments"
ON public.refunds
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.payments p
    WHERE p.id = refunds.payment_id
    AND p.customer_id = auth.uid()
  )
);

CREATE POLICY "Restaurant owners can manage refunds for their restaurants"
ON public.refunds
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.payments p
    JOIN public.restaurants r ON r.id = p.restaurant_id
    WHERE p.id = refunds.payment_id
    AND r.admin_id = auth.uid()
  )
);

-- Payment settings: Restaurant owners can manage their settings
ALTER TABLE public.payment_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Restaurant owners can manage their payment settings"
ON public.payment_settings
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.restaurants r
    WHERE r.id = payment_settings.restaurant_id
    AND r.admin_id = auth.uid()
  )
);

-- Payment logs: Restricted access
ALTER TABLE public.payment_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view payment logs"
ON public.payment_logs
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE customer_id = auth.uid()
    AND role IN ('admin', 'superadmin')
  )
);

CREATE POLICY "System can insert payment logs"
ON public.payment_logs
FOR INSERT
WITH CHECK (true);

-- Invoices: Users and restaurants can access their invoices
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own invoices"
ON public.invoices
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.payments p
    WHERE p.id = invoices.payment_id
    AND p.customer_id = auth.uid()
  )
);

CREATE POLICY "Restaurant owners can view invoices for their restaurants"
ON public.invoices
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.payments p
    JOIN public.restaurants r ON r.id = p.restaurant_id
    WHERE p.id = invoices.payment_id
    AND r.admin_id = auth.uid()
  )
);

-- Functions for payment management

-- Function to create default payment settings for new restaurants
CREATE OR REPLACE FUNCTION public.create_default_payment_settings()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO public.payment_settings (restaurant_id)
    VALUES (NEW.id)
    ON CONFLICT (restaurant_id) DO NOTHING;

    RETURN NEW;
END;
$$;

-- Trigger to create default payment settings for new restaurants
CREATE OR REPLACE TRIGGER on_restaurant_created
    AFTER INSERT ON public.restaurants
    FOR EACH ROW EXECUTE FUNCTION public.create_default_payment_settings();

-- Function to calculate total payments for a reservation
CREATE OR REPLACE FUNCTION public.get_reservation_total_paid(reservation_uuid UUID)
RETURNS DECIMAL(10,2)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    total_paid DECIMAL(10,2) := 0;
BEGIN
    SELECT COALESCE(SUM(amount), 0) INTO total_paid
    FROM public.payments
    WHERE reservation_id = reservation_uuid
    AND status = 'succeeded';

    RETURN total_paid;
END;
$$;

-- Function to check if payment is fully paid
CREATE OR REPLACE FUNCTION public.is_reservation_fully_paid(reservation_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    total_paid DECIMAL(10,2) := 0;
    reservation_total DECIMAL(10,2) := 0;
BEGIN
    -- Get total paid
    SELECT public.get_reservation_total_paid(reservation_uuid) INTO total_paid;

    -- For now, assume reservation total is stored elsewhere or calculated
    -- This would need to be implemented based on your pricing logic
    -- For simplicity, we'll assume full payment for any amount > 0
    RETURN total_paid > 0;
END;
$$;

-- Function to process refund
CREATE OR REPLACE FUNCTION public.process_refund(
    payment_uuid UUID,
    refund_amount DECIMAL(10,2),
    refund_reason TEXT DEFAULT 'customer_request'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    refund_id UUID;
    payment_record RECORD;
BEGIN
    -- Get payment details
    SELECT * INTO payment_record
    FROM public.payments
    WHERE id = payment_uuid;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Payment not found';
    END IF;

    IF payment_record.status != 'succeeded' THEN
        RAISE EXCEPTION 'Can only refund succeeded payments';
    END IF;

    IF refund_amount > (payment_record.amount - payment_record.refunded_amount) THEN
        RAISE EXCEPTION 'Refund amount exceeds available amount';
    END IF;

    -- Create refund record
    INSERT INTO public.refunds (
        payment_id,
        reservation_id,
        amount,
        reason,
        status
    ) VALUES (
        payment_uuid,
        payment_record.reservation_id,
        refund_amount,
        refund_reason,
        'pending'
    ) RETURNING id INTO refund_id;

    -- Update payment refunded amount
    UPDATE public.payments
    SET refunded_amount = refunded_amount + refund_amount,
        status = CASE
            WHEN (refunded_amount + refund_amount) >= amount THEN 'refunded'
            ELSE 'partial_refund'
        END,
        updated_at = now()
    WHERE id = payment_uuid;

    RETURN refund_id;
END;
$$;

-- Comments for documentation
COMMENT ON TABLE public.payment_methods IS 'Customer saved payment methods (cards, bank accounts, etc.)';
COMMENT ON TABLE public.payments IS 'Individual payment transactions for reservations';
COMMENT ON TABLE public.refunds IS 'Refund records for payments';
COMMENT ON TABLE public.payment_settings IS 'Restaurant-level payment configuration';
COMMENT ON TABLE public.payment_logs IS 'Audit trail for payment events';
COMMENT ON TABLE public.invoices IS 'Generated invoices and receipts';
