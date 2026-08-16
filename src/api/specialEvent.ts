/**
 * Special Event API
 * Handles CRUD operations for special events (private dining, catering, etc.)
 */

import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { SpecialEvent } from "./types";

export type SpecialEventInput = Partial<SpecialEvent> & Record<string, unknown>;
import { loyaltyApi } from "./loyalty";
import { errorTracker } from "@/utils/error-tracking";

export const specialEventApi = {
  /**
   * Get all special events
   */
  getAll: async (limit = 50, offset = 0): Promise<SpecialEvent[]> => {
    try {
      const { data, error } = await supabase.from("special_events")
        .select(`
          *,
          restaurant:restaurants!fk_special_events_restaurant (
            id,
            name,
            image_url
          ),
          location:restaurant_locations!special_events_location_id_fkey (
            id,
            location_name,
            address,
            city,
            state
          )
        `)
        .order("event_date", { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) throw error;
      return (data || []) as unknown as unknown as SpecialEvent[];
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'get_all_special_events' });
      handleApiError(error, { showToast: false });
      return [];
    }
  },

  /**
   * Get special events by user ID
   */
  getByUserId: async (userId: string): Promise<SpecialEvent[]> => {
    try {
      const { data, error } = await supabase.from("special_events")
        .select(`
          *,
          restaurant:restaurants!fk_special_events_restaurant (
            id,
            name,
            image_url
          ),
          location:restaurant_locations!special_events_location_id_fkey (
            id,
            location_name,
            address,
            city,
            state
          )
        `)
        .eq("user_id", userId)
        .order("event_date", { ascending: false });

      if (error) throw error;
      return (data || []) as unknown as unknown as SpecialEvent[];
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'get_special_events_by_user' });
      handleApiError(error, { showToast: false });
      return [];
    }
  },

  /**
   * Get special events by restaurant ID
   */
  getByRestaurantId: async (restaurantId: string): Promise<SpecialEvent[]> => {
    try {
      const { data, error } = await supabase.from("special_events")
        .select(`
          *,
          restaurant:restaurants!fk_special_events_restaurant (
            id,
            name,
            image_url
          ),
          location:restaurant_locations!special_events_location_id_fkey (
            id,
            location_name,
            address,
            city,
            state
          )
        `)
        .eq("restaurant_id", restaurantId)
        .order("event_date", { ascending: true });

      if (error) throw error;
      return (data || []) as unknown as unknown as SpecialEvent[];
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'get_special_events_by_restaurant' });
      handleApiError(error, { showToast: false });
      return [];
    }
  },

  /**
   * Get special event by ID
   */
  getById: async (id: string): Promise<SpecialEvent | null> => {
    try {
      const { data, error } = await supabase.from("special_events")
        .select(`
          *,
          restaurant:restaurants!fk_special_events_restaurant (
            id,
            name,
            image_url
          ),
          location:restaurant_locations!special_events_location_id_fkey (
            id,
            location_name,
            address,
            city,
            state
          )
        `)
        .eq("id", id)
        .maybeSingle();

      if (error) throw error;
      return data as unknown as unknown as SpecialEvent;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'get_special_event_by_id' });
      handleApiError(error, { showToast: false });
      return null;
    }
  },

  /**
   * Create a new special event
   */
  create: async (event: Omit<SpecialEvent, "id" | "created_at" | "updated_at">): Promise<SpecialEvent | null> => {
    try {
      const insertData = {
        ...event,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase.from("special_events")
        .insert(insertData as never)
        .select()
        .single();

      if (error) throw error;
      return data as unknown as SpecialEvent;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'create_special_event' });
      handleApiError(error, { showToast: false });
      return null;
    }
  },

  /**
   * Update a special event
   */
  update: async (id: string, updates: Partial<SpecialEventInput>): Promise<SpecialEvent | null> => {
    try {
      const { data, error } = await supabase.from("special_events")
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        } as never)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as unknown as SpecialEvent;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'update_special_event' });
      handleApiError(error, { showToast: false });
      return null;
    }
  },

  /**
   * Delete a special event
   */
  delete: async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase.from("special_events")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return true;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'delete_special_event' });
      handleApiError(error, { showToast: false });
      return false;
    }
  },

  /**
   * Update event status
   */
  updateStatus: async (id: string, status: string): Promise<SpecialEvent | null> => {
    try {
      const { data, error } = await supabase.from("special_events")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      
      // Award loyalty points if status is updated to completed
      if (status === 'completed' && data && (data as any).user_id) {
        await loyaltyApi.addPoints((data as any).user_id, 50, "Completed special event");
      }
      
      return data as unknown as SpecialEvent;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'update_special_event_status' });
      handleApiError(error, { showToast: false });
      return null;
    }
  },

  /**
   * Update payment status
   */
  updatePaymentStatus: async (id: string, paymentStatus: string): Promise<SpecialEvent | null> => {
    try {
      const { data, error } = await supabase.from("special_events")
        .update({ payment_status: paymentStatus, updated_at: new Date().toISOString() } as never)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as unknown as SpecialEvent;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'update_special_event_payment' });
      handleApiError(error, { showToast: false });
      return null;
    }
  },

  /**
   * Update event details (quote, deposit, notes)
   */
  updateDetails: async (id: string, details: { quote_estimate?: number, deposit_amount?: number, internal_notes?: string }): Promise<SpecialEvent | null> => {
    try {
      const { data, error } = await supabase.from("special_events")
        .update({ ...details, updated_at: new Date().toISOString() } as never)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as unknown as SpecialEvent;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'update_special_event_details' });
      handleApiError(error, { showToast: false });
      return null;
    }
  },

  /**
   * Get order items for a special event
   */
  getOrderItems: async (eventId: string): Promise<any[]> => {
    try {
      const { data, error } = await supabase.from("special_event_order_items")
        .select(`
          *,
          menu_item:menu_items (
            name,
            price
          )
        `)
        .eq("special_event_id", eventId);

      if (error) throw error;
      return data;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'get_special_event_order_items' });
      handleApiError(error, { showToast: false });
      return [];
    }
  },

  /**
   * Add order items to a special event
   */
  addOrderItems: async (items: any[]): Promise<any[] | null> => {
    try {
      const { data, error } = await supabase.from("special_event_order_items")
        .insert(items)
        .select();

      if (error) throw error;
      return data;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'add_special_event_order_items' });
      handleApiError(error, { showToast: false });
      return null;
    }
  },

  /**
   * Remove an order item from a special event
   */
  removeOrderItem: async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase.from("special_event_order_items")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return true;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'remove_special_event_order_item' });
      handleApiError(error, { showToast: false });
      return false;
    }
  },

  /**
   * Get special event statistics for a restaurant
   */
  getStatsByRestaurant: async (restaurantId: string): Promise<{
    total: number;
    pending: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    totalRevenue: number;
  }> => {
    try {
      const { data, error } = await supabase.from("special_events")
        .select("status, quote_estimate")
        .eq("restaurant_id", restaurantId);

      if (error) throw error;

      const stats = {
        total: data.length,
        pending: data.filter((e: any) => e.status === 'pending').length,
        confirmed: data.filter((e: any) => e.status === 'confirmed').length,
        completed: data.filter((e: any) => e.status === 'completed').length,
        cancelled: data.filter((e: any) => e.status === 'cancelled').length,
        totalRevenue: data.reduce((sum: number, e: any) => sum + (e.quote_estimate || 0), 0)
      };

      return stats;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'get_special_event_stats' });
      handleApiError(error, { showToast: false });
      return {
        total: 0,
        pending: 0,
        confirmed: 0,
        completed: 0,
        cancelled: 0,
        totalRevenue: 0
      };
    }
  },
};

export default specialEventApi;
