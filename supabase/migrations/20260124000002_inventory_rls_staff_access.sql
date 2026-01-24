-- Migration to enhance inventory RLS policies to include staff access
-- This ensures that both restaurant owners and assigned staff can access inventory data.

-- 1. DROP OLD POLICIES (to replace them with better ones)
DROP POLICY IF EXISTS "Restaurant owners can manage ingredients" ON public.ingredients;
DROP POLICY IF EXISTS "Restaurant owners can manage stock levels" ON public.stock_levels;
DROP POLICY IF EXISTS "Restaurant owners can manage stock transactions" ON public.stock_transactions;

-- Drop new policies if they exist (for idempotency in case of partial failures)
DROP POLICY IF EXISTS "Users can view ingredients of their restaurants" ON public.ingredients;
DROP POLICY IF EXISTS "Users can manage ingredients of their restaurants" ON public.ingredients;
DROP POLICY IF EXISTS "Users can view stock levels of their restaurants" ON public.stock_levels;
DROP POLICY IF EXISTS "Users can manage stock levels of their restaurants" ON public.stock_levels;
DROP POLICY IF EXISTS "Users can view transactions of their restaurants" ON public.stock_transactions;
DROP POLICY IF EXISTS "Users can manage transactions of their restaurants" ON public.stock_transactions;

-- 2. CREATE NEW INCLUSIVE POLICIES

-- Helper function to check restaurant access (optional, but let's stick to inline for now for simplicity in migration)

-- INGREDIENTS POLICIES
CREATE POLICY "Users can view ingredients of their restaurants" ON public.ingredients
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.restaurants r 
        WHERE r.id = ingredients.restaurant_id 
        AND (r.admin_id = auth.uid() OR EXISTS (SELECT 1 FROM public.restaurant_staff rs WHERE rs.restaurant_id = r.id AND rs.user_id = auth.uid()))
    )
);

CREATE POLICY "Users can manage ingredients of their restaurants" ON public.ingredients
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.restaurants r 
        WHERE r.id = ingredients.restaurant_id 
        AND (r.admin_id = auth.uid() OR EXISTS (SELECT 1 FROM public.restaurant_staff rs WHERE rs.restaurant_id = r.id AND rs.user_id = auth.uid()))
    )
) WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.restaurants r 
        WHERE r.id = restaurant_id 
        AND (r.admin_id = auth.uid() OR EXISTS (SELECT 1 FROM public.restaurant_staff rs WHERE rs.restaurant_id = r.id AND rs.user_id = auth.uid()))
    )
);

-- STOCK_LEVELS POLICIES
CREATE POLICY "Users can view stock levels of their restaurants" ON public.stock_levels
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.restaurants r 
        WHERE r.id = stock_levels.restaurant_id 
        AND (r.admin_id = auth.uid() OR EXISTS (SELECT 1 FROM public.restaurant_staff rs WHERE rs.restaurant_id = r.id AND rs.user_id = auth.uid()))
    )
);

CREATE POLICY "Users can manage stock levels of their restaurants" ON public.stock_levels
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.restaurants r 
        WHERE r.id = stock_levels.restaurant_id 
        AND (r.admin_id = auth.uid() OR EXISTS (SELECT 1 FROM public.restaurant_staff rs WHERE rs.restaurant_id = r.id AND rs.user_id = auth.uid()))
    )
) WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.restaurants r 
        WHERE r.id = restaurant_id 
        AND (r.admin_id = auth.uid() OR EXISTS (SELECT 1 FROM public.restaurant_staff rs WHERE rs.restaurant_id = r.id AND rs.user_id = auth.uid()))
    )
);

-- STOCK_TRANSACTIONS POLICIES
CREATE POLICY "Users can view transactions of their restaurants" ON public.stock_transactions
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.restaurants r 
        WHERE r.id = stock_transactions.restaurant_id 
        AND (r.admin_id = auth.uid() OR EXISTS (SELECT 1 FROM public.restaurant_staff rs WHERE rs.restaurant_id = r.id AND rs.user_id = auth.uid()))
    )
);

CREATE POLICY "Users can manage transactions of their restaurants" ON public.stock_transactions
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.restaurants r 
        WHERE r.id = stock_transactions.restaurant_id 
        AND (r.admin_id = auth.uid() OR EXISTS (SELECT 1 FROM public.restaurant_staff rs WHERE rs.restaurant_id = r.id AND rs.user_id = auth.uid()))
    )
) WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.restaurants r 
        WHERE r.id = restaurant_id 
        AND (r.admin_id = auth.uid() OR EXISTS (SELECT 1 FROM public.restaurant_staff rs WHERE rs.restaurant_id = r.id AND rs.user_id = auth.uid()))
    )
);
