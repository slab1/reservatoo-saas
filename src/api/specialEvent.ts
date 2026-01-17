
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
          restaurant:restaurant_id (
            id,
            name,
            image_url
          ),
          location:location_id (
            id,
            name,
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
          restaurant:restaurant_id (
            id,
            name,
            image_url
          ),
          location:location_id (
            id,
            name,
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
          restaurant:restaurant_id (
            id,
            name,
            image_url
          ),
          location:location_id (
            id,
            name,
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
