-- Add missing performance indexes
-- Addresses audit finding MEDIUM #10: Missing database indexes

-- Index on reservations.status for filtered queries (dashboard, filtering)
CREATE INDEX IF NOT EXISTS idx_reservations_status ON reservations(status);

-- Index on notifications.read for unread notification queries
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);

-- Composite index for common reservation queries
CREATE INDEX IF NOT EXISTS idx_reservations_status_date ON reservations(status, reservation_date);

-- Index on notifications.user_id + read for user unread count queries
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, read);

-- Index on error_logs.created_at for time-based queries
CREATE INDEX IF NOT EXISTS idx_error_logs_created_at ON error_logs(created_at DESC);

-- Index on stock_transactions for audit trail queries
CREATE INDEX IF NOT EXISTS idx_stock_transactions_ingredient ON stock_transactions(ingredient_id);
CREATE INDEX IF NOT EXISTS idx_stock_transactions_created ON stock_transactions(created_at DESC);
