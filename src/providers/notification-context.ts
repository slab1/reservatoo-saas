import { createContext } from 'react';
import type { NotificationContextType } from './notification-types';

export const NotificationContext = createContext<NotificationContextType | undefined>(undefined);
