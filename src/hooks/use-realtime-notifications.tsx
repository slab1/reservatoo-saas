import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { toast } from 'sonner';
import { notificationsApi } from '@/api/notifications';
import { Notification as DbNotification } from '@/api/types';

// PWA Push Notification Setup
const setupPushNotifications = async (userId: string) => {
  if ('serviceWorker' in navigator && 'PushManager' in window) {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Service Worker registered:', registration);

      // Request permission for push notifications
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        console.log('Push notification permission granted');

        // Get push subscription
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(
            import.meta.env.VITE_VAPID_PUBLIC_KEY ||
            'BKxQzAQrI9C8W7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K7K'
          )
        });

        // Send subscription to server
        await supabase.from('push_subscriptions').upsert({
          user_id: userId,
          subscription: JSON.stringify(subscription),
          user_agent: navigator.userAgent,
          created_at: new Date().toISOString()
        });

        return subscription;
      }
    } catch (error) {
      console.error('Push notification setup failed:', error);
    }
  }
  return null;
};

// Helper function to convert VAPID key
function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export type RealtimeNotificationType = 'reservation_confirmed' | 'reservation_cancelled' | 'table_ready' | 'special_offer' | 'review_response' | 'new_booking' | 'reservation_reminder' | 'system_announcement';

export interface RealtimeNotification {
  id: string;
  type: RealtimeNotificationType;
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
  const isInitialFetchDone = useRef(false);

  // Convert DB notification to UI notification
  const mapDbToRealtime = useCallback((n: DbNotification): RealtimeNotification => ({
    id: n.id,
    type: n.type as RealtimeNotificationType,
    title: n.title,
    message: n.message,
    data: n.data,
    timestamp: new Date(n.created_at),
    read: n.read
  }), []);

  // Fetch initial notifications
  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    
    const dbNotifications = await notificationsApi.getUserNotifications(user.id);
    const mapped = dbNotifications.map(mapDbToRealtime);
    
    setNotifications(mapped);
    setUnreadCount(mapped.filter(n => !n.read).length);
    isInitialFetchDone.current = true;
  }, [user, mapDbToRealtime]);

  const addNotification = useCallback(async (notification: Omit<RealtimeNotification, 'id' | 'timestamp' | 'read'>, persist = true) => {
    if (!user) return;

    let id = Date.now().toString();
    let timestamp = new Date();

    if (persist) {
      const dbResult = await notificationsApi.createNotification({
        user_id: user.id,
        customer_id: user.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        data: notification.data,
        read: false
      } as any);
      
      if (dbResult) {
        id = dbResult.id;
        timestamp = new Date(dbResult.created_at);
      }
    }

    const newNotification: RealtimeNotification = {
      ...notification,
      id,
      timestamp,
      read: false
    };

    // Only add to state if it doesn't exist (to avoid duplicates from realtime listener)
    setNotifications(prev => {
      if (prev.some(n => n.id === id)) return prev;
      const updated = [newNotification, ...prev.slice(0, 49)];
      return updated;
    });
    
    setUnreadCount(prev => prev + 1);

    // Show toast notification
    toast.success(notification.title, {
      description: notification.message,
      duration: 5000
    });

    // Browser notification if permission granted and page is hidden
    if (Notification.permission === 'granted' && document.hidden) {
      new Notification(notification.title, {
        body: notification.message,
        icon: '/favicon.ico',
        badge: '/favicon.ico'
      });
    }
  }, [user]);

  const markAsRead = useCallback(async (notificationId: string) => {
    setNotifications(prev => 
      prev.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
    
    // Sync with DB
    await notificationsApi.markAsRead(notificationId);
  }, []);

  const markAllAsRead = useCallback(async () => {
    if (!user) return;
    
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
    
    // Sync with DB
    await notificationsApi.markAllAsRead(user.id);
  }, [user]);

  const clearAll = useCallback(async () => {
    if (!user) return;
    
    setNotifications([]);
    setUnreadCount(0);
    
    // Sync with DB
    await notificationsApi.clearAll(user.id);
  }, [user]);

  const requestNotificationPermission = useCallback(async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!user) return;

    if (!isInitialFetchDone.current) {
      fetchNotifications();
      setupPushNotifications(user.id);
    }

    requestNotificationPermission();

    // 1. Subscribe to NEW notifications for this user
    const notificationsChannel = supabase
      .channel('user_notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          const newDbNotif = payload.new as DbNotification;
          const mapped = mapDbToRealtime(newDbNotif);
          
          setNotifications(prev => {
            if (prev.some(n => n.id === mapped.id)) return prev;
            return [mapped, ...prev.slice(0, 49)];
          });
          setUnreadCount(prev => prev + 1);
          
          // Show toast for background-created notifications
          toast.info(mapped.title, {
            description: mapped.message,
            duration: 5000
          });
        }
      )
      .subscribe();

    // 2. Fallback listeners for immediate UI feedback (will also persist to DB)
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
          table: 'reviews',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          const { new: newRecord, old: oldRecord } = payload;
          
          if (newRecord.response && !oldRecord.response) {
            addNotification({
              type: 'review_response',
              title: 'New Response to Your Review',
              message: `A restaurant has responded to your review.`,
              data: newRecord
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(notificationsChannel);
      supabase.removeChannel(reservationChannel);
      supabase.removeChannel(waitlistChannel);
      supabase.removeChannel(reviewChannel);
    };
  }, [user, addNotification, requestNotificationPermission, fetchNotifications, mapDbToRealtime]);

  return {
    notifications,
    unreadCount,
    addNotification,
    markAsRead,
    markAllAsRead,
    clearAll,
    requestNotificationPermission,
    refreshNotifications: fetchNotifications
  };
}
