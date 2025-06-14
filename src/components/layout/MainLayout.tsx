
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

  return (
    <div className="min-h-screen flex flex-col">
      <Header>
        <NotificationCenter
          notifications={notifications}
          onMarkAsRead={markAsRead}
          onMarkAllAsRead={markAllAsRead}
          onDismiss={handleDismissNotification}
        />
      </Header>
      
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
