import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { WaitlistEntry as WaitlistEntryType } from '@/api/types';

// Export the WaitlistEntry type for use in other files
export type WaitlistEntry = WaitlistEntryType;

export const waitlistApi = {
  // Get all waitlist entries
  getAll: async (): Promise<WaitlistEntry[]> => {
    try {
      const { data, error } = await supabase.from("waitlist_entries").select("*");

      if (error) throw error;
      return (data || []).map((item: any) => ({
        ...item,
        status: item.status as WaitlistEntry['status'],
        phone_number: item.phone_number,
        quoted_wait_time: item.estimated_wait_time,
        join_time: item.created_at
      }));
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  // Get waitlist entries for a specific restaurant
  getByRestaurantId: async (restaurantId: string): Promise<WaitlistEntry[]> => {
    try {
      const { data, error } = await supabase
        .from("waitlist_entries")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      return (data || []).map((item: any) => ({
        ...item,
        status: item.status as WaitlistEntry['status'],
        phone_number: item.phone_number,
        quoted_wait_time: item.estimated_wait_time,
        join_time: item.created_at
      }));
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  // Get waitlist entry by ID
  getById: async (id: string): Promise<WaitlistEntry | null> => {
    try {
      const { data, error } = await supabase
        .from("waitlist_entries")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      return data ? {
        ...data,
        status: data.status as WaitlistEntry['status'],
        phone_number: data.phone_number,
        quoted_wait_time: data.estimated_wait_time,
        join_time: data.created_at
      } : null;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  // Create a new waitlist entry
  create: async (entry: Partial<WaitlistEntry> & { restaurant_id: string; party_size: number; status: WaitlistEntry['status'] }): Promise<WaitlistEntry | null> => {
    try {
      const { data, error } = await supabase
        .from("waitlist_entries")
        .insert({ 
          restaurant_id: entry.restaurant_id,
          party_size: entry.party_size,
          phone_number: entry.phone_number,
          estimated_wait_time: entry.quoted_wait_time,
          customer_id: entry.customer_id,
          status: entry.status || "waiting"
        })
        .select()
        .single();

      if (error) throw error;
      return data ? {
        id: data.id,
        restaurant_id: data.restaurant_id,
        customer_id: data.customer_id,
        party_size: data.party_size,
        status: data.status as WaitlistEntry['status'],
        quoted_wait_time: data.estimated_wait_time,
        phone_number: data.phone_number
      } : null;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  // Update a waitlist entry status (seat, cancel, etc.)
  updateStatus: async (id: string, status: WaitlistEntry["status"]): Promise<WaitlistEntry | null> => {
    try {
      const { data, error } = await supabase
        .from("waitlist_entries")
        .update({ status, seated_time: status === 'seated' ? new Date().toISOString() : undefined })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data ? {
        ...data,
        status: data.status as WaitlistEntry['status'],
        phone_number: data.phone_number,
        quoted_wait_time: data.estimated_wait_time,
        join_time: data.created_at
      } : null;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  // Update estimated wait time
  updateWaitTime: async (id: string, quotedWaitTime: number): Promise<WaitlistEntry | null> => {
    try {
      const { data, error } = await supabase
        .from("waitlist_entries")
        .update({ 
          estimated_wait_time: quotedWaitTime,
          updated_at: new Date().toISOString() 
        })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data ? {
        ...data,
        status: data.status as WaitlistEntry['status'],
        phone_number: data.phone_number,
        quoted_wait_time: data.estimated_wait_time,
        join_time: data.created_at
      } : null;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  // Mark notification as sent
  markNotificationSent: async (id: string): Promise<WaitlistEntry | null> => {
    try {
      const { data, error } = await supabase
        .from("waitlist_entries")
        .update({ 
          notification_sent: true,
          updated_at: new Date().toISOString() 
        })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data ? {
        ...data,
        status: data.status as WaitlistEntry['status'],
        phone_number: data.phone_number,
        quoted_wait_time: data.estimated_wait_time,
        join_time: data.created_at
      } : null;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  // Delete a waitlist entry
  delete: async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("waitlist_entries")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },
};

export default waitlistApi;
