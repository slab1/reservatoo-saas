
export interface WaitlistEntry {
  id: string;
  restaurant_id: string;
  name: string;
  phone: string;
  email?: string;
  party_size: number;
  wait_time?: number;
  status: 'waiting' | 'seated' | 'cancelled' | 'no-show';
  created_at: string;
  updated_at: string;
  notes?: string;
  estimated_wait_time?: number;
  quoted_wait_time?: number;
  notification_preference?: 'sms' | 'email' | 'both' | 'none';
  special_requests?: string;
}
