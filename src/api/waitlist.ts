import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { WaitlistEntry } from "./types";
import { toast } from "sonner";

// Re-export the WaitlistEntry type so it can be imported from this module
 type LocalWaitlistEntry = {
  id: string;
  restaurant_id: string;
  name: string;
  phone: string;
  party_size: number;
  special_requests?: string;
  estimated_wait_time?: number;
  notification_sent?: boolean;
  user_id?: string;
  status: "waiting" | "seated" | "cancelled";
  created_at: string;
  updated_at: string;
};


export const waitlistApi = {
  addToWaitlist: async (entry: Omit<WaitlistEntry, 'status' | 'created_at' | 'updated_at'>): Promise<WaitlistEntry> => {
    try {
      const { data, error } = await supabase
        .from('waitlist')
        .insert({
          ...entry,
          status: 'waiting',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select('*')
        .single();

      if (error) throw error;
      return data as WaitlistEntry;
    } catch (error) {
      console.error('Error adding to waitlist:', error);
      return handleApiError(error);
    }
  },

  getRestaurantWaitlist: async (restaurantId: string): Promise<WaitlistEntry[]> => {
    try {
      const { data, error } = await supabase
        .from('waitlist')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .in('status', ['waiting', 'seated'])
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data as  WaitlistEntry[];
    } catch (error) {
      console.error('Error getting waitlist:', error);
      return handleApiError(error);
    }
  },

  updateStatus: async (entryId: string, status: WaitlistEntry['status'], additional?: Partial<WaitlistEntry>): Promise<WaitlistEntry> => {
    try {
      const { data, error } = await supabase
        .from('waitlist')
        .update({
          status,
          updated_at: new Date().toISOString(),
          ...additional
        })
        .eq('id', entryId)
        .select('*')
        .single();

      if (error) throw error;
      return data as  WaitlistEntry;
    } catch (error) {
      console.error('Error updating waitlist status:', error);
      return handleApiError(error);
    }
  },

  notifyGuest: async (entryId: string): Promise<boolean> => {
    try {
      // In a real application, this would send an SMS via Twilio or similar service
      const { data, error } = await supabase
        .from('waitlist')
        .update({
          notification_sent: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', entryId)
        .select('*')
        .single();

      if (error) throw error;
      
      const typedData = data as WaitlistEntry;
      toast.success(`Guest ${typedData.name} has been notified`);
      return true;
    } catch (error) {
      console.error('Error notifying guest:', error);
      toast.error('Failed to notify guest');
      return false;
    }
  }
};
