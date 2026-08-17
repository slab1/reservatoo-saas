-- Fix: notifications_type_check missing 'new_contact_message'
-- Regression from 20260817000011 (trg_notify_restaurant_contact): the trigger
-- inserts notifications with type='new_contact_message', but the type CHECK
-- constraint was never extended → EVERY restaurant-scoped contact message
-- insert fails 23514 and rolls back (public contact form broken live).
ALTER TABLE public.notifications DROP CONSTRAINT notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (
  type = ANY (ARRAY[
    'reservation_confirmed','reservation_cancelled','table_ready','special_offer',
    'review_response','new_booking','reservation_reminder','system_announcement',
    'staff_assigned','schedule_update','shift_reminder','staff_invitation',
    'booking_confirmation','booking_cancellation','reminder','cancellation',
    'waitlist_update','review_request','system_notification','system_alert',
    'loyalty_update','payment_confirmation','general','new_contact_message'
  ])
);