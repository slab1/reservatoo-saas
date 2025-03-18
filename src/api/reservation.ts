
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Reservation } from "./types";

export const reservationApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*, profiles(*), restaurant_locations(*), tables(*)");
      
      if (error) throw error;
      
      return data as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByUser: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*, restaurant_locations(*), tables(*)")
        .eq("user_id", userId)
        .order("reservation_date", { ascending: false });
      
      if (error) throw error;
      
      return data as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByRestaurantLocation: async (locationId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*, profiles(*), tables(*)")
        .eq("restaurant_location_id", locationId)
        .order("reservation_date", { ascending: true });
      
      if (error) throw error;
      
      return data as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*, profiles(*), restaurant_locations(*), tables(*)")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (reservationData: Partial<Reservation>) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .insert(reservationData)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, reservationData: Partial<Reservation>) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update(reservationData)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  cancel: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update({ status: "cancelled" })
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  }
};
