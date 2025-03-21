import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Reservation } from "./types";

export const reservationApi = {
  getByUserId: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*, location:restaurant_locations(*), table:tables(*)")
        .eq("user_id", userId)
        .order("reservation_date", { ascending: false });
      
      if (error) throw error;
      
      return data as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  getByLocationId: async (locationId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*, user:profiles(*), table:tables(*)")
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
        .select("*, user:profiles(*), location:restaurant_locations(*), table:tables(*)")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*, user:profiles(*), location:restaurant_locations(*), table:tables(*)")
        .order("reservation_date", { ascending: false });
      
      if (error) throw error;
      
      return data as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  create: async (reservation: {
    user_id: string,
    restaurant_location_id?: string,
    table_id?: string,
    reservation_date: string,
    reservation_time: string,
    party_size: number,
    special_requests?: string,
    status?: string
  }) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .insert(reservation)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  update: async (id: string, updates: {
    table_id?: string,
    reservation_date?: string,
    reservation_time?: string,
    party_size?: number,
    status?: string,
    special_requests?: string
  }) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  updateStatus: async (id: string, status: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update({ status })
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
  },
  
  delete: async (id: string) => {
    try {
      const { error } = await supabase
        .from("reservations")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  }
};
