-- Migration: restaurant_deletion_logs — audit trail for restaurant deletions
-- Date: 2026-08-17
-- Purpose: client/src/api/restaurant/base.ts best-effort logs deletions into this
--          table "(table may not exist)" — it never did. Create it so the audit
--          trail records. restaurant_id uses ON DELETE SET NULL so the log row
--          SURVIVES the restaurant's deletion (an audit log that cascades away
--          with its subject is useless). Reason stays on the log row.
-- RLS:
--   INSERT  authenticated — author must be the caller (deleted_by = auth.uid())
--   SELECT  platform admins + the restaurant's own admin/owner (post-delete it's admins)

CREATE TABLE IF NOT EXISTS public.restaurant_deletion_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE SET NULL,
    reason text,
    deleted_at timestamptz NOT NULL DEFAULT now(),
    deleted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE public.restaurant_deletion_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS restaurant_deletion_logs_insert ON public.restaurant_deletion_logs;
CREATE POLICY restaurant_deletion_logs_insert ON public.restaurant_deletion_logs
    FOR INSERT TO authenticated
    WITH CHECK (
        deleted_by = auth.uid()
        AND restaurant_id IS NOT NULL
    );

DROP POLICY IF EXISTS restaurant_deletion_logs_select ON public.restaurant_deletion_logs;
CREATE POLICY restaurant_deletion_logs_select ON public.restaurant_deletion_logs
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
              AND ur.role IN ('system_admin', 'superadmin')
        )
        OR EXISTS (
            SELECT 1 FROM public.restaurants r
            WHERE r.id = restaurant_deletion_logs.restaurant_id
              AND (r.admin_id = auth.uid() OR r.owner_id = auth.uid())
        )
    );