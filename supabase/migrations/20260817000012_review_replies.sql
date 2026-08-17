-- Migration: review_replies — restaurant owner replies to guest reviews
-- Date: 2026-08-17
-- Purpose: Owners respond publicly to reviews on their restaurant.
--          Separate table (not columns on reviews) keeps author edit/delete
--          policies untouched and gives clean per-reply moderation.
-- RLS:
--   INSERT  authenticated — writer only for restaurants they run (admin_id/owner_id) or platform admins
--   SELECT  anon + authenticated — public-facing content (rendered on restaurant pages)
--   UPDATE  owner/admin     — edit own restaurant's replies (body edits)
--   DELETE  owner/admin     — remove replies on their restaurants

CREATE TABLE IF NOT EXISTS public.review_replies (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id uuid NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
    restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.review_replies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS review_replies_insert ON public.review_replies;
CREATE POLICY review_replies_insert ON public.review_replies
    FOR INSERT TO authenticated
    WITH CHECK (
        user_id = auth.uid()
        AND (
            EXISTS (
                SELECT 1 FROM public.restaurants r
                WHERE r.id = review_replies.restaurant_id
                  AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
            )
            OR EXISTS (
                SELECT 1 FROM public.user_roles ur
                WHERE ur.user_id = auth.uid()
                  AND ur.role IN ('system_admin', 'superadmin')
            )
        )
    );

DROP POLICY IF EXISTS review_replies_select ON public.review_replies;
CREATE POLICY review_replies_select ON public.review_replies
    FOR SELECT TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS review_replies_update ON public.review_replies;
CREATE POLICY review_replies_update ON public.review_replies
    FOR UPDATE TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.restaurants r
            WHERE r.id = review_replies.restaurant_id
              AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
        )
        OR EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
              AND ur.role IN ('system_admin', 'superadmin')
        )
    );

DROP POLICY IF EXISTS review_replies_delete ON public.review_replies;
CREATE POLICY review_replies_delete ON public.review_replies
    FOR DELETE TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.restaurants r
            WHERE r.id = review_replies.restaurant_id
              AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
        )
        OR EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
              AND ur.role IN ('system_admin', 'superadmin')
        )
    );

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_review_replies_updated_at') THEN
        CREATE TRIGGER trg_review_replies_updated_at
        BEFORE UPDATE ON public.review_replies
        FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
    END IF;
END;
$$;