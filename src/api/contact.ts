/**
 * Contact Form API
 * Handles submission and storage of contact form messages
 */

import { supabase } from "@/integrations/supabase/client";

// `contact_messages` is not present in the generated Supabase types yet.
const db = supabase as unknown as {
  from: (table: string) => any;
};
import { handleApiError } from "./utils";
import { errorTracker } from "@/utils/error-tracking";

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  type: 'general' | 'support' | 'partnership' | 'feedback' | 'press' | string;
  status: 'new' | 'read' | 'resolved' | 'archived';
  created_at: string;
  updated_at: string;
  user_id?: string;
  restaurant_id?: string | null;
}

export interface ContactMessageInput {
  name: string;
  email: string;
  subject: string;
  message: string;
  type: 'general' | 'support' | 'partnership' | 'feedback' | 'press' | string;
  user_id?: string;
  restaurant_id?: string | null;
}

export const contactApi = {
  /**
   * Submit a new contact message
   */
  submit: async (messageData: ContactMessageInput): Promise<ContactMessage | null> => {
    try {
      // Server-side duplicate guard: same email+message within last 5 min.
      // Wrapped in try/catch so any lookup failure falls back to plain insert.
      try {
        const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
        const { data: existing, error: lookupError } = await db
          .from("contact_messages")
          .select("*")
          .eq("email", messageData.email)
          .eq("message", messageData.message)
          .gte("created_at", fiveMinAgo)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!lookupError && existing) {
          return existing as ContactMessage;
        }
      } catch {
        // Fall through to plain insert on duplicate-lookup failure.
      }

      const insertData = {
        name: messageData.name,
        email: messageData.email,
        subject: messageData.subject,
        message: messageData.message,
        type: messageData.type,
        user_id: messageData.user_id || null,
        restaurant_id: messageData.restaurant_id || null,
        status: 'new',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await db
        .from("contact_messages")
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;
      
      return data as ContactMessage;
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
   * Get all contact messages (admin only)
   */
  getAll: async (limit = 50, offset = 0): Promise<ContactMessage[]> => {
    try {
      const { data, error } = await db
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
      const { data, error } = await db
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
      const { data, error } = await db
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
      const { data, error } = await db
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
      const { error } = await db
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
      const { count, error } = await db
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
