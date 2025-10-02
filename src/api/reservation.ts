
import { supabase } from "@/integrations/supabase/client";
import { handleApiError, isApiError } from "./utils";
import { Reservation, ReservationInput } from "./types";
import { RealtimePostgresUpdatePayload } from "@supabase/supabase-js";
import { errorTracker } from "@/utils/error-tracking";

export const reservationApi = {
  getByUserId: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(`
          *,
          location:restaurant_location_id (
            id,
            address,
            city,
            state,
            zip,
            phone,
            restaurant_id,
            created_at,
            updated_at,
            restaurant:restaurant_id (
              id,
              name,
              image_url
            )
          )
        `)
        .eq("customer_id", userId)
        .order("reservation_date", { ascending: false });

      if (error) throw error;
      
      // Transform data to include restaurant details
      const transformedData = data.map(reservation => {
        const location = reservation.location as any;
        
        return {
          ...reservation,
          restaurant: location?.restaurant || null
        };
      });
      
      return transformedData as unknown as Reservation[];
    } catch (error) {
      const result = handleApiError(error);
      return [];
    }
  },

  getByLocationId: async (locationId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(`
          id, 
          customer_id, 
          restaurant_location_id, 
          table_id, 
          reservation_date, 
          reservation_time, 
          party_size, 
          status, 
          special_requests, 
          created_at, 
          updated_at,
          location:restaurant_location_id(
            id,
            address,
            city,
            state,
            zip,
            phone,
            restaurant_id,
            created_at,
            updated_at,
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
        const location = reservation.location as any;
        
        return {
          ...reservation,
          restaurant: location?.restaurant || null
        };
      });
      
      return transformedData as unknown as Reservation[];
    } catch (error) {
      const result = handleApiError(error);
      return [];
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(`
          id, 
          customer_id, 
          restaurant_location_id, 
          table_id, 
          reservation_date, 
          reservation_time, 
          party_size, 
          status, 
          special_requests, 
          created_at, 
          updated_at,
          location:restaurant_location_id(
            id,
            address,
            city,
            state,
            zip,
            phone,
            restaurant_id,
            created_at,
            updated_at,
            restaurant:restaurant_id(
              id,
              name,
              image_url
            )
          ),
          table:table_id(
            id,
            table_number,
            capacity,
            section
          )
        `)
        .eq("id", id)
        .maybeSingle();

      if (error) throw error;
      
      if (!data) {
        return null;
      }
      
      // Transform to include restaurant details
      const location = data.location as any;
      
      const transformedData = {
        ...data,
        restaurant: location?.restaurant || null
      };
      
      return transformedData as unknown as Reservation;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'get_reservation_by_id',
        reservationId: id
      });
      const result = handleApiError(error);
      return null;
    }
  },

  create: async (reservation: ReservationInput) => {
    try {
      // Validate required fields
      if (!reservation.customer_id || !reservation.restaurant_location_id || !reservation.table_id) {
        throw new Error("Missing required fields for reservation");
      }
      
      const { data, error } = await supabase
        .from("reservations")
        .insert(reservation)
        .select(
          `id, user_id, restaurant_location_id, table_id, reservation_date, reservation_time, party_size, status, special_requests, created_at, updated_at`
        )
        .single();

      if (error) {
        errorTracker.captureError(error, 'error', {
          context: 'create_reservation',
          reservation
        });
        throw error;
      }
      
      return data as unknown as Reservation;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'create_reservation_catch',
        reservation
      });
      const result = handleApiError(error);
      return null;
    }
  },

  update: async (id: string, updates: Partial<ReservationInput>) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update(updates)
        .eq("id", id)
        .select(
          `*, location:restaurant_location_id (*, restaurant:restaurant_id (*))`
        );

      if (error) throw error;
      return data as unknown as Reservation[];
    } catch (error) {
      const result = handleApiError(error);
      return [];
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
      const result = handleApiError(error);
      return null;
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
      return !!data;
    } catch (error) {
      const result = handleApiError(error);
      return false;
    }
  },

  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(`
          id,
          customer_id,
          restaurant_location_id,
          table_id,
          reservation_date,
          reservation_time,
          party_size,
          status,
          special_requests,
          created_at,
          updated_at,
          profiles:customer_id (
            first_name,
            last_name,
            email
          ),
          restaurant_locations:restaurant_location_id (
            id,
            address,
            city,
            state,
            zip,
            phone,
            restaurant_id,
            created_at,
            updated_at,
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
        return {
          ...item,
          user: item.profiles || null,
          restaurant: (item.restaurant_locations as any)?.restaurant || null,
          location: item.restaurant_locations || null,
          table: item.tables || null,
        };
      });

      return formattedData;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'get_all_reservations'
      });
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
      errorTracker.captureError(error as Error, 'error', {
        context: 'update_reservation_status',
        reservationId: id,
        status
      });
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
