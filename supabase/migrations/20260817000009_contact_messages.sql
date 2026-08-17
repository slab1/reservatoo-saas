-- Migration: contact_messages — functional contact pipeline
-- Date: 2026-08-17
-- Purpose: Make the platform /contact page actually work (previously inserted
-- into a table that did NOT exist anywhere — every submission 100% failed),
-- and give restaurant owners a scoped channel to interact with customers who
-- contact their restaurant (Contact.tsx ?restaurant=<id>).
--
-- Access model:
--   INSERT   : anon + authenticated (spam guard = length CHECKs only)
--   SELECT   : own submissions (authenticated), restaurant owner/staff
--              (scoped via restaurants.admin_id/owner_id + restaurant_staff),
--              platform admin (is_admin())
--   UPDATE   : owner (own restaurants' messages: mark read/resolved),
--              admin (is_admin())
--   DELETE   : admin only
--   Notifications on new messages: follow-up (flag in handoff), not in this pass.

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL DEFAULT '',
  message text NOT NULL,
  type text NOT NULL DEFAULT 'general',
  status text NOT NULL DEFAULT 'new',
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT contact_messages_status_check CHECK (status IN ('new', 'read', 'resolved', 'archived')),
  CONSTRAINT contact_messages_type_check CHECK (type IN ('general', 'support', 'partnership', 'feedback', 'press', 'restaurant')),
  CONSTRAINT contact_messages_message_length CHECK (char_length(message) BETWEEN 1 AND 4000),
  CONSTRAINT contact_messages_email_length CHECK (char_length(email) BETWEEN 3 AND 255)
);

COMMENT ON TABLE public.contact_messages IS
  'Contact form submissions. restaurant_id set => message for the restaurant owner; NULL => platform inquiry.';

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Anyone (guest or diner) may submit; content constrained by CHECKs.
DROP POLICY IF EXISTS "contact_messages_insert_any" ON public.contact_messages;
CREATE POLICY "contact_messages_insert_any" ON public.contact_messages
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

-- Users can read back their own submissions.
DROP POLICY IF EXISTS "contact_messages_select_own" ON public.contact_messages;
CREATE POLICY "contact_messages_select_own" ON public.contact_messages
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Restaurant owners/staff see messages for their restaurants only.
DROP POLICY IF EXISTS "contact_messages_select_owner" ON public.contact_messages;
CREATE POLICY "contact_messages_select_owner" ON public.contact_messages
  FOR SELECT TO authenticated
  USING (
    restaurant_id IS NOT NULL
    AND (
      restaurant_id IN (
        SELECT id FROM public.restaurants
        WHERE admin_id = auth.uid() OR owner_id = auth.uid()
      )
      OR restaurant_id IN (
        SELECT restaurant_id FROM public.restaurant_staff
        WHERE user_id = auth.uid() AND role IN ('manager', 'owner')
      )
    )
  );

-- Platform admins can read everything.
DROP POLICY IF EXISTS "contact_messages_select_admin" ON public.contact_messages;
CREATE POLICY "contact_messages_select_admin" ON public.contact_messages
  FOR SELECT TO authenticated
  USING (is_admin());

-- Owners may update (mark read/resolved) only their restaurants' messages.
DROP POLICY IF EXISTS "contact_messages_update_owner" ON public.contact_messages;
CREATE POLICY "contact_messages_update_owner" ON public.contact_messages
  FOR UPDATE TO authenticated
  USING (
    restaurant_id IS NOT NULL
    AND restaurant_id IN (
      SELECT id FROM public.restaurants
      WHERE admin_id = auth.uid() OR owner_id = auth.uid()
    )
  )
  WITH CHECK (
    restaurant_id IS NOT NULL
    AND restaurant_id IN (
      SELECT id FROM public.restaurants
      WHERE admin_id = auth.uid() OR owner_id = auth.uid()
    )
  );

-- Admins can update + delete any message.
DROP POLICY IF EXISTS "contact_messages_update_admin" ON public.contact_messages;
CREATE POLICY "contact_messages_update_admin" ON public.contact_messages
  FOR UPDATE TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "contact_messages_delete_admin" ON public.contact_messages;
CREATE POLICY "contact_messages_delete_admin" ON public.contact_messages
  FOR DELETE TO authenticated
  USING (is_admin());