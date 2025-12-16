import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { WaitlistEntry as WaitlistEntryType } from '@/api/types';

// Export the WaitlistEntry type for use in other files
export type WaitlistEntry = WaitlistEntryType;

export const waitlistApi = {
  // Get all waitlist entries
  getAll: async (): Promise<WaitlistEntry[]> => {
    try {
      const { data, error } = await (supabase as any).from("waitlist").select("*");

      if (error) throw error;
      return (data || []).map((item: any) => ({
        ...item,
        status: item.status as WaitlistEntry['status']
      }));
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  // Get waitlist entries for a specific restaurant
  getByRestaurantId: async (restaurantId: string): Promise<WaitlistEntry[]> => {
    try {
      const { data, error } = await (supabase as any)
        .from("waitlist")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      return (data || []).map((item: any) => ({
        ...item,
        status: item.status as WaitlistEntry['status']
      }));
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  // Get waitlist entry by ID
  getById: async (id: string): Promise<WaitlistEntry | null> => {
    try {
      const { data, error } = await (supabase as any)
        .from("waitlist")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      return data ? {
        ...data,
        status: data.status as WaitlistEntry['status']
      } : null;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  // Create a new waitlist entry
  create: async (entry: Omit<WaitlistEntry, "id" | "jion_time" | "seated_time">): Promise<WaitlistEntry | null> => {
    try {
      const { data, error } = await (supabase as any)
        .from("waitlist")
        .insert({ ...entry, status: "waiting" })
        .select()
        .single();

      if (error) throw error;
      return data ? {
        ...data,
        status: data.status as WaitlistEntry['status']
      } : null;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  // Update a waitlist entry status (seat, cancel, etc.)
  updateStatus: async (id: string, status: WaitlistEntry["status"]): Promise<WaitlistEntry | null> => {
    try {
      const { data, error } = await (supabase as any)
        .from("waitlist")
        .update({ status, seated_time: status === 'seated' ? new Date().toISOString() : undefined })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data ? {
        ...data,
        status: data.status as WaitlistEntry['status']
      } : null;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  // Update estimated wait time
  updateWaitTime: async (id: string, quotedWaitTime: number): Promise<WaitlistEntry | null> => {
    try {
      const { data, error } = await (supabase as any)
        .from("waitlist")
        .update({ 
          estimated_wait_time: quotedWaitTime,
          seated_time: new Date().toISOString() 
        })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data ? {
        ...data,
        status: data.status as WaitlistEntry['status']
      } : null;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  // Mark notification as sent
  markNotificationSent: async (id: string): Promise<WaitlistEntry | null> => {
    try {
      const { data, error } = await (supabase as any)
        .from("waitlist")
        .update({ 
          notification_sent: true,
          seated_time: new Date().toISOString() 
        })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data ? {
        ...data,
        status: data.status as WaitlistEntry['status']
      } : null;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  // Delete a waitlist entry
  delete: async (id: string): Promise<boolean> => {
    try {
      const { error } = await (supabase as any)
        .from("waitlist")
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
