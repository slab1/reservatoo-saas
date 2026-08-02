-- Add composite index on notifications for better query performance
-- This improves the common query pattern: WHERE user_id = ? ORDER BY created_at DESC

CREATE INDEX IF NOT EXISTS idx_notifications_user_id_created_at_desc 
ON public.notifications(user_id, created_at DESC);

-- Also add a partial index for unread notifications (common filter)
CREATE INDEX IF NOT EXISTS idx_notifications_user_id_is_read_created_at_desc 
ON public.notifications(user_id, is_read, created_at DESC) 
WHERE is_read = false;

COMMENT ON INDEX idx_notifications_user_id_created_at_desc ON public.notifications 
IS 'Composite index for user notifications sorted by recency';

COMMENT ON INDEX idx_notifications_user_id_is_read_created_at_desc ON public.notifications 
IS 'Partial index for unread notifications sorted by recency';
