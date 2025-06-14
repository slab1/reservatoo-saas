
import { ReactNode } from 'react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PWAInstallPrompt } from '@/components/pwa/PWAInstallPrompt';
import { OfflineIndicator } from '@/components/pwa/OfflineIndicator';
import { NotificationCenter } from '@/components/notifications/NotificationCenter';
import { useRealtimeNotifications } from '@/hooks/use-realtime-notifications';

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    addNotification
  } = useRealtimeNotifications();

  const handleDismissNotification = (id: string) => {
    markAsRead(id);
  };

  // Map RealtimeNotification to the expected Notification type
  const mappedNotifications = notifications.map(notification => ({
    id: notification.id,
    type: getNotificationType(notification.type),
    title: notification.title,
    message: notification.message,
    timestamp: notification.timestamp,
    read: notification.read
  }));

  function getNotificationType(realtimeType: string): 'success' | 'warning' | 'info' | 'error' {
    switch (realtimeType) {
      case 'reservation_confirmed':
        return 'success';
      case 'reservation_cancelled':
        return 'warning';
      case 'table_ready':
        return 'success';
      case 'special_offer':
        return 'info';
      case 'review_response':
        return 'info';
      default:
        return 'info';
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header 
        notificationCenter={
          <NotificationCenter
            notifications={mappedNotifications}
            onMarkAsRead={markAsRead}
            onMarkAllAsRead={markAllAsRead}
            onDismiss={handleDismissNotification}
          />
        }
      />
      
      <main className="flex-1">
        {children}
      </main>
      
      <Footer />
      
      {/* PWA Features */}
      <PWAInstallPrompt />
      <OfflineIndicator />
    </div>
  );
}
