import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Notification } from "./types";

export const notificationsApi = {
  /**
   * Fetch notifications for a user
   */
  getUserNotifications: async (customer_id: string): Promise<Notification[]> => {
    try {
      const { data, error } = await (supabase as any)
        .from("notifications")
        .select("*")
        .eq("customer_id", customer_id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Notification[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  /**
   * Mark a notification as read
   */
  markAsRead: async (id: string): Promise<boolean> => {
    try {
      const { error } = await (supabase as any)
        .from("notifications")
        .update({ read: true })
        .eq("id", id);
      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },

  /**
   * Create a notification
   */
  createNotification: async (notification: Omit<Notification, "id" | "created_at">): Promise<Notification | null> => {
    try {
      const { data, error } = await (supabase as any)
        .from("notifications")
        .insert(notification)
        .select()
        .single();
      if (error) throw error;
      return data as Notification;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },
};
