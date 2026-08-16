
-- 1. Realtime: scope the notifications topic to the subscriber's own user id.
--    The reservations / reviews patterns are kept as-is since they are not user-scoped channels.
DROP POLICY IF EXISTS "allow_select_specific_public_topics" ON realtime.messages;
CREATE POLICY "allow_select_specific_public_topics"
ON realtime.messages
FOR SELECT
TO authenticated
USING (
  (realtime.topic() LIKE 'public:reservations:%')
  OR (realtime.topic() LIKE 'public:reviews:%')
  OR (realtime.topic() = 'public:notifications:' || auth.uid()::text)
);

-- Also scope the INSERT policy so a malicious authenticated client can't broadcast
-- into another user's notifications topic.
DROP POLICY IF EXISTS "allow_insert_specific_public_topics" ON realtime.messages;
CREATE POLICY "allow_insert_specific_public_topics"
ON realtime.messages
FOR INSERT
TO authenticated
WITH CHECK (
  (realtime.topic() LIKE 'public:reservations:%')
  OR (realtime.topic() LIKE 'public:reviews:%')
  OR (realtime.topic() = 'public:notifications:' || auth.uid()::text)
);

-- 2. special_events.user_is_admin: drop the column. First rewrite the policy that references it.
DROP POLICY IF EXISTS "Users can update their own special event requests" ON public.special_events;

ALTER TABLE public.special_events DROP COLUMN IF EXISTS user_is_admin;

CREATE POLICY "Users can update their own special event requests"
ON public.special_events
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- 3. api_usage_logs: replace broken JWT-claim policies with is_admin().
DROP POLICY IF EXISTS "api_usage_logs_insert_admin" ON public.api_usage_logs;
DROP POLICY IF EXISTS "api_usage_logs_select_admin" ON public.api_usage_logs;

CREATE POLICY "api_usage_logs_insert_admin"
ON public.api_usage_logs
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "api_usage_logs_select_admin"
ON public.api_usage_logs
FOR SELECT
TO authenticated
USING (public.is_admin());
