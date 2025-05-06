
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Reservation, ReservationInput } from "./types";
import { RealtimePostgresUpdatePayload } from "@supabase/supabase-js";


export const reservationApi = {
  getByUserId: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(`
          id, 
          user_id, 
          restaurant_location_id, 
          table_id, 
          reservation_date, 
          reservation_time, 
          party_size, 
          status, 
          special_requests, 
          created_at, 
          updated_at,
          restaurant_locations(
            id,
            address,
            city,
            state,
            restaurant:restaurant_id(
              id,
              name,
              image_url
            )
          )
        `)
        .eq("user_id", userId)
        .order("reservation_date", { ascending: false });

      if (error) throw error;
      
      // Transform data to include restaurant details
      const transformedData = data.map(reservation => {
        // Explicitly handle the nested restaurant object inside restaurant_locations
        const restaurantLocation = reservation.restaurant_locations as any;
        
        return {
          ...reservation,
          restaurant: restaurantLocation?.restaurant || null
        };
      });
      
      return transformedData as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByLocationId: async (locationId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(`
          id, 
          user_id, 
          restaurant_location_id, 
          table_id, 
          reservation_date, 
          reservation_time, 
          party_size, 
          status, 
          special_requests, 
          created_at, 
          updated_at,
          restaurant_locations(
            id,
            address,
            city,
            state,
            restaurant:restaurant_id(
              id,
              name,
              image_url
            )
          )
        `)
        .eq("restaurant_location_id", locationId)
        .order("reservation_date", { ascending: true });

      if (error) throw error;
      
      // Transform data to include restaurant details
      const transformedData = data.map(reservation => {
        // Explicitly handle the nested restaurant object inside restaurant_locations
        const restaurantLocation = reservation.restaurant_locations as any;
        
        return {
          ...reservation,
          restaurant: restaurantLocation?.restaurant || null
        };
      });
      
      return transformedData as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(`
          id, 
          user_id, 
          restaurant_location_id, 
          table_id, 
          reservation_date, 
          reservation_time, 
          party_size, 
          status, 
          special_requests, 
          created_at, 
          updated_at,
          restaurant_locations(
            id,
            address,
            city,
            state,
            restaurant:restaurant_id(
              id,
              name,
              image_url
            )
          )
        `)
        .eq("id", id)
        .single();

      if (error) throw error;
      
      // Transform to include restaurant details
      // Explicitly handle the nested restaurant object inside restaurant_locations
      const restaurantLocation = data.restaurant_locations as any;
      
      const transformedData = {
        ...data,
        restaurant: restaurantLocation?.restaurant || null
      };
      
      return transformedData as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (reservation: ReservationInput) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .insert(reservation)
        .select(
          "id, user_id, restaurant_location_id, table_id, reservation_date, reservation_time, party_size, status, created_at, updated_at"
        )
        .single();

      if (error) throw error;
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, updates: Partial<ReservationInput>) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update(updates)
        .eq("id", id)
        .select(
          "id, user_id, restaurant_location_id, table_id, reservation_date, reservation_time, party_size, status, created_at, updated_at"
        );

      if (error) throw error;
      return data as Reservation[];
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
        .select("id, status, updated_at")
        .single();

      if (error) throw error;
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .delete()
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return !!data; // Return `true` if deletion was successful
    } catch (error) {
      return handleApiError(error);
    }
  },

  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(`
          id,
          user_id,
          restaurant_location_id,
          table_id,
          reservation_date,
          reservation_time,
          party_size,
          status,
          special_requests,
          created_at,
          updated_at,
          profiles:user_id (
            first_name,
            last_name,
            email
          ),
          restaurant_locations:restaurant_location_id (
            id,
            address,
            city,
            state,
            restaurant:restaurant_id (
              id,
              name,
              image_url,
              description
            )
          ),
          tables:table_id (*)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Transform the data to match the Reservation type
      const formattedData = data.map((item) => {
        // Explicitly handle the nested restaurant object inside restaurant_locations
        const restaurantLocation = item.restaurant_locations as any;
        
        return {
          ...item,
          user: item.profiles || null,
          restaurant: restaurantLocation?.restaurant || null,
          location: item.restaurant_locations || null,
          table: item.tables || null,
        };
      });

      return formattedData;
    } catch (error) {
      console.error("Error getting all reservations:", error);
      return [];
    }
  },

  updateStatus: async (id: string, status: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Error updating reservation status:", error);
      throw error;
    }
  },

  // New method to subscribe to reservation status changes
  subscribeToStatusChanges: (
    callback: (payload: RealtimePostgresUpdatePayload<Reservation>) => void
  ) => {
    const channel = supabase
      .channel("reservation_status_changes")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "reservations",
          filter: "status=eq.confirmed",
        },
        callback
      )
      .subscribe();

    return channel;
  },
};
