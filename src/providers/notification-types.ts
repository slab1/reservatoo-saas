import { RealtimeNotificationType } from '@/api/types';

export interface RealtimeNotification {
  id: string;
  type: RealtimeNotificationType;
  title: string;
  message: string;
  data?: any;
  timestamp: Date;
  read: boolean;
}

export interface NotificationPreferences {
  email_enabled: boolean;
  sms_enabled: boolean;
  push_enabled: boolean;
  booking_confirmations: boolean;
  reservation_reminders: boolean;
  special_offers: boolean;
  system_notifications: boolean;
  marketing_emails: boolean;
}
