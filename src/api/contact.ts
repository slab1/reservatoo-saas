/**
 * Contact Form API
 * Handles submission and storage of contact form messages
 */

import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { errorTracker } from "@/utils/error-tracking";

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  type: 'general' | 'support' | 'partnership' | 'feedback' | 'press' | 'restaurant' | string;
  status: 'new' | 'read' | 'resolved' | 'archived';
  restaurant_id?: string | null;
  created_at: string;
  updated_at: string;
  user_id?: string;
}

export interface ContactMessageInput {
  name: string;
  email: string;
  subject: string;
  message: string;
  type: 'general' | 'support' | 'partnership' | 'feedback' | 'press' | 'restaurant' | string;
  restaurant_id?: string | null;
  user_id?: string;
}

export const contactApi = {
  /**
   * Submit a new contact message.
   * Inserts WITHOUT a SELECT readback: anon callers have no SELECT policy on
   * their own rows (RLS), so .select()/.single() would fail for guests. The
   * returned object is a local echo — the page only checks truthiness.
   */
  submit: async (messageData: ContactMessageInput): Promise<ContactMessage | null> => {
    try {
      const insertData = {
        name: messageData.name,
        email: messageData.email,
        subject: messageData.subject,
        message: messageData.message,
        type: messageData.type,
        restaurant_id: messageData.restaurant_id ?? null,
        user_id: messageData.user_id || null,
        status: 'new',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("contact_messages")
        .insert(insertData);

      if (error) throw error;

      return {
        id: '',
        ...insertData,
      } as ContactMessage;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'contact_message_submit',
        messageData: { name: messageData.name, email: messageData.email }
      });
      handleApiError(error);
      return null;
    }
  },

  /**
   * Get contact messages for a set of restaurants (owner/staff scoped by RLS).
   */
  getForRestaurants: async (restaurantIds: string[], limit = 50): Promise<ContactMessage[]> => {
    try {
      if (!restaurantIds.length) return [];
      const { data, error } = await supabase
        .from("contact_messages")
        .select("*")
        .in("restaurant_id", restaurantIds)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) throw error;
      return (data || []) as ContactMessage[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  /**
   * Get all contact messages (admin only)
   */
  getAll: async (limit = 50, offset = 0): Promise<ContactMessage[]> => {
    try {
      const { data, error } = await supabase
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) throw error;
      return (data || []) as ContactMessage[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  /**
   * Get contact messages by status
   */
  getByStatus: async (status: string, limit = 50): Promise<ContactMessage[]> => {
    try {
      const { data, error } = await supabase
        .from("contact_messages")
        .select("*")
        .eq("status", status)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) throw error;
      return (data || []) as ContactMessage[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  /**
   * Get contact message by ID
   */
  getById: async (id: string): Promise<ContactMessage | null> => {
    try {
      const { data, error } = await supabase
        .from("contact_messages")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      return data as ContactMessage;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  /**
   * Update contact message status
   */
  updateStatus: async (id: string, status: ContactMessage['status']): Promise<ContactMessage | null> => {
    try {
      const { data, error } = await supabase
        .from("contact_messages")
        .update({
          status,
          updated_at: new Date().toISOString()
        })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as ContactMessage;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  /**
   * Delete a contact message
   */
  delete: async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("contact_messages")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },

  /**
   * Get unread message count
   */
  getUnreadCount: async (): Promise<number> => {
    try {
      const { count, error } = await supabase
        .from("contact_messages")
        .select("*", { count: 'exact', head: true })
        .eq("status", "new");

      if (error) throw error;
      return count || 0;
    } catch (error) {
      handleApiError(error);
      return 0;
    }
  },
};

export default contactApi;
