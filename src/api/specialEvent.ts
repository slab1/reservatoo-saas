
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { SpecialEvent } from "./types";

export const specialEventApi = {
  getByUserId: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("special_events")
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
      
      return (data || []) as unknown as SpecialEvent[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  getByRestaurantId: async (restaurantId: string) => {
    try {
      const { data, error } = await supabase
        .from("special_events")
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
      
      return (data || []) as unknown as SpecialEvent[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("special_events")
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
      
      return data as unknown as SpecialEvent;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  updateStatus: async (id: string, status: string) => {
    try {
      const { data, error } = await supabase
        .from("special_events")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  updatePaymentStatus: async (id: string, paymentStatus: string) => {
    try {
      const { data, error } = await supabase
        .from("special_events")
        .update({ payment_status: paymentStatus, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  updateDetails: async (id: string, details: { quote_estimate?: number, deposit_amount?: number, internal_notes?: string }) => {
    try {
      const { data, error } = await supabase
        .from("special_events")
        .update({ ...details, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  getOrderItems: async (eventId: string) => {
    try {
      const { data, error } = await supabase
        .from("special_event_order_items")
        .select(`
          *,
          menu_item:menu_items(*)
        `)
        .eq("special_event_id", eventId);

      if (error) throw error;
      return (data || []) as unknown as any[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  addOrderItem: async (item: { special_event_id: string, menu_item_id: string, quantity: number, unit_price: number, notes?: string }) => {
    try {
      const { data, error } = await supabase
        .from("special_event_order_items")
        .insert(item)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  removeOrderItem: async (id: string) => {
    try {
      const { error } = await supabase
        .from("special_event_order_items")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },

  create: async (eventData: any) => {
    try {
      const { data, error } = await supabase
        .from("special_events")
        .insert({
          ...eventData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  }
};
