import { useContext } from 'react';
import { NotificationContext } from './notification-context';

export type { NotificationContextType } from './notification-types';

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
