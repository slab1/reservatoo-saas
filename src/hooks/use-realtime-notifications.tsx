
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { toast } from 'sonner';

export interface RealtimeNotification {
  id: string;
  type: 'reservation_confirmed' | 'reservation_cancelled' | 'table_ready' | 'special_offer' | 'review_response';
  title: string;
  message: string;
  data?: any;
  timestamp: Date;
  read: boolean;
}

export function useRealtimeNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<RealtimeNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const addNotification = useCallback((notification: Omit<RealtimeNotification, 'id' | 'timestamp' | 'read'>) => {
    const newNotification: RealtimeNotification = {
      ...notification,
      id: Date.now().toString(),
      timestamp: new Date(),
      read: false
    };

    setNotifications(prev => [newNotification, ...prev.slice(0, 49)]); // Keep last 50
    setUnreadCount(prev => prev + 1);

    // Show toast notification
    toast.success(notification.title, {
      description: notification.message,
      duration: 5000
    });

    // Browser notification if permission granted
    if (Notification.permission === 'granted') {
      new Notification(notification.title, {
        body: notification.message,
        icon: '/favicon.ico',
        badge: '/favicon.ico'
      });
    }
  }, []);

  const markAsRead = useCallback((notificationId: string) => {
    setNotifications(prev => 
      prev.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!user) return;

    requestNotificationPermission();

    // Subscribe to reservation updates
    const reservationChannel = supabase
      .channel('reservation_updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'reservations',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          const { new: newRecord, old: oldRecord } = payload;
          
          if (newRecord.status !== oldRecord.status) {
            if (newRecord.status === 'confirmed') {
              addNotification({
                type: 'reservation_confirmed',
                title: 'Reservation Confirmed!',
                message: `Your reservation for ${new Date(newRecord.reservation_date).toLocaleDateString()} has been confirmed.`,
                data: newRecord
              });
            } else if (newRecord.status === 'cancelled') {
              addNotification({
                type: 'reservation_cancelled',
                title: 'Reservation Cancelled',
                message: `Your reservation for ${new Date(newRecord.reservation_date).toLocaleDateString()} has been cancelled.`,
                data: newRecord
              });
            }
          }
        }
      )
      .subscribe();

    // Subscribe to waitlist updates
    const waitlistChannel = supabase
      .channel('waitlist_updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'waitlist',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          const { new: newRecord } = payload;
          
          if (newRecord.status === 'ready') {
            addNotification({
              type: 'table_ready',
              title: 'Your Table is Ready!',
              message: `Your table for ${newRecord.party_size} is now available. Please check in within 10 minutes.`,
              data: newRecord
            });
          }
        }
      )
      .subscribe();

    // Subscribe to review responses
    const reviewChannel = supabase
      .channel('review_responses')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'restaurant_reviews',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          const { new: newRecord, old: oldRecord } = payload;
          
          if (newRecord.owner_response && !oldRecord.owner_response) {
            addNotification({
              type: 'review_response',
              title: 'Restaurant Responded to Your Review',
              message: 'The restaurant owner has responded to your review.',
              data: newRecord
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(reservationChannel);
      supabase.removeChannel(waitlistChannel);
      supabase.removeChannel(reviewChannel);
    };
  }, [user, addNotification]);

  return {
    notifications,
    unreadCount,
    addNotification,
    markAsRead,
    markAllAsRead,
    requestNotificationPermission
  };
}
