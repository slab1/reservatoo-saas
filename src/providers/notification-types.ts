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

export interface NotificationContextType {
  notifications: RealtimeNotification[];
  unreadCount: number;
  preferences: NotificationPreferences | null;
  addNotification: (notification: Omit<RealtimeNotification, 'id' | 'timestamp' | 'read'>, persist?: boolean) => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  clearAll: () => Promise<void>;
  requestNotificationPermission: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  updatePreferences: (newPrefs: Partial<NotificationPreferences>) => Promise<void>;
}
